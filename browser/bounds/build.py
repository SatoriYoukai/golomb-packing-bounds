#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
"""Build and verify the offline expanded Golomb bounds browser checker."""

import argparse
import base64
import gzip
import hashlib
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import zlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
DEFAULT_OUT = REPO / "docs" / "bounds.html"

# Two expanded mixtures and two 4096-grid price vectors, in worker order.
CERT_PATHS = (
    "t6/6912.json",
    "upper/t6-4096.json",
    "t7/12288.json",
    "upper/t7-4096.json",
)
WORKER_FILES = ("lower.js", "upper.js", "worker.js")
PLACEHOLDERS = (
    "<!-- CSS -->",
    "<!-- WORKER -->",
    "<!-- BUNDLE -->",
    "<!-- APP -->",
    "<!-- LICENSE -->",
)
ZIG_FLAGS = (
    "c++",
    "-target",
    "wasm32-freestanding",
    "-O3",
    "-std=c++17",
    "-nostdlib",
    "-nostdinc++",
    "-fno-builtin",
    "-fno-exceptions",
    "-fno-rtti",
    "-Wl,--no-entry",
    "-Wl,--export-memory",
    "-Wl,--strip-all",
)
HEX64 = re.compile(r"^[0-9a-f]{64}$")
SCRIPT_OPEN = re.compile(r"<script\b", re.IGNORECASE)
SCRIPT_CLOSE = re.compile(r"</script\b", re.IGNORECASE)


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def read_bytes(path, label=None):
    if not path.is_file():
        raise FileNotFoundError(f"missing {label or path.name}")
    return path.read_bytes()


def read_text(path, label=None):
    return read_bytes(path, label).decode("utf-8").replace("\r\n", "\n")


def parse_json(text):
    def unique(pairs):
        obj = dict(pairs)
        require(len(obj) == len(pairs), "duplicate JSON key")
        return obj

    def reject(tok):
        raise ValueError(f"unsupported JSON number: {tok}")

    return json.loads(
        text, object_pairs_hook=unique, parse_float=reject, parse_constant=reject
    )


def stringify_ints(v):
    """Stringify all integers (including nested) so JS JSON.parse loses no precision."""
    if isinstance(v, bool):
        return v
    if isinstance(v, int):
        return str(v)
    if isinstance(v, list):
        return [stringify_ints(x) for x in v]
    if isinstance(v, dict):
        return {k: stringify_ints(val) for k, val in v.items()}
    return v


def exact_eq(a, b):
    if type(a) is not type(b):
        return False
    if isinstance(a, dict):
        return a.keys() == b.keys() and all(exact_eq(a[k], b[k]) for k in a)
    if isinstance(a, list):
        return len(a) == len(b) and all(exact_eq(x, y) for x, y in zip(a, b))
    return a == b


def decode_b64(val, label):
    require(isinstance(val, str), f"{label} must be base64 string")
    try:
        raw = base64.b64decode(val.encode("ascii"), validate=True)
    except (UnicodeEncodeError, ValueError) as exc:
        raise ValueError(f"invalid base64 in {label}") from exc
    require(
        base64.b64encode(raw).decode("ascii") == val, f"non-canonical base64 in {label}"
    )
    return raw


def check_wasm(data):
    require(data.startswith(b"\x00asm\x01\x00\x00\x00"), "invalid Wasm binary")
    worker = read_text(HERE / "worker.js")
    require(
        f'const wasmPin = "{sha256(data)}";' in worker,
        "Wasm differs from worker.js pin. Use Zig 0.13.0 or review the new binary before updating its pin.",
    )
    return data


def compressed_certificate(data):
    # Python versions using zlib directly with mtime=0 may set a host OS byte.
    # Normalize the advisory gzip OS field to 'unknown'.
    raw = gzip.compress(data, compresslevel=9, mtime=0)
    return raw[:9] + b"\xff" + raw[10:]


def in_script(page, marker):
    before = page[: page.index(marker)]
    opens = [m.start() for m in SCRIPT_OPEN.finditer(before)]
    closes = [m.start() for m in SCRIPT_CLOSE.finditer(before)]
    return bool(opens) and (not closes or opens[-1] > closes[-1])


def load_certs():
    ext = REPO / "extensions"
    manifest = parse_json(read_text(ext / "manifest.json", "extensions/manifest.json"))
    require(isinstance(manifest, dict), "manifest.json must be an object")
    out = []
    for rel in CERT_PATHS:
        meta = manifest.get(rel)
        require(isinstance(meta, dict), f"missing manifest entry: {rel}")
        h = meta.get("sha256")
        require(
            isinstance(h, str) and bool(HEX64.fullmatch(h)),
            f"bad manifest sha256: {rel}",
        )
        raw = read_bytes(ext / rel, rel)
        require(sha256(raw) == h, f"sha256 mismatch: {rel}")
        if "bytes" in meta:
            require(
                type(meta["bytes"]) is int and len(raw) == meta["bytes"],
                f"size mismatch: {rel}",
            )
        out.append((rel, raw, stringify_ints(meta)))
    worker = read_text(HERE / "worker.js")
    pinned = re.search(r"const pins = (\[.*?\]);", worker, re.DOTALL)
    require(
        pinned and parse_json(pinned[1]) == [sha256(raw) for _, raw, _ in out],
        "Certificate digests differ from worker.js pins",
    )
    return out


def render_shell():
    """Substitute non-bundle placeholders and split page.html at <!-- BUNDLE -->."""
    page = read_text(HERE / "page.html")
    for m in PLACEHOLDERS:
        require(page.count(m) == 1, f"page.html must contain {m!r} once")
    css = read_text(HERE / "style.css")
    worker = '"use strict";\n' + "".join(
        t if t.endswith("\n") else t + "\n"
        for t in (read_text(HERE / f) for f in WORKER_FILES)
    )
    app = read_text(HERE / "controller.js") + "\n" + read_text(HERE / "app.js")
    require("</style" not in css.lower(), "style.css contains </style")
    require("</script" not in worker.lower(), "worker scripts contain </script")
    require("</script" not in app.lower(), "app.js contains </script")

    lic = read_text(REPO / "LICENSE", "LICENSE")
    if in_script(page, "<!-- LICENSE -->"):
        require("</script" not in lic.lower(), "LICENSE contains </script")
    else:
        lic = html.escape(lic, quote=False)

    parts = {
        "<!-- CSS -->": css,
        "<!-- WORKER -->": worker,
        "<!-- APP -->": app,
        "<!-- LICENSE -->": lic,
    }
    before, after = page.split("<!-- BUNDLE -->", 1)
    pat = re.compile("|".join(re.escape(k) for k in parts))
    return pat.sub(lambda m: parts[m.group(0)], before), pat.sub(
        lambda m: parts[m.group(0)], after
    )


def compile_wasm(zig_arg):
    src = HERE / "expanded.cpp"
    require(src.is_file(), "missing expanded.cpp")
    zig = (
        str(Path(zig_arg).resolve())
        if zig_arg and Path(zig_arg).is_file()
        else shutil.which(zig_arg or "zig")
    )
    if not zig:
        raise FileNotFoundError(f"zig not found: {zig_arg or 'PATH'}")
    with tempfile.TemporaryDirectory(prefix="expanded-bounds-") as tmp:
        out = Path(tmp) / "expanded.wasm"
        res = subprocess.run(
            [zig, *ZIG_FLAGS, src.name, "-o", str(out)],
            cwd=HERE,
            capture_output=True,
            text=True,
            check=False,
        )
        if res.returncode:
            raise RuntimeError(
                f"zig c++ failed ({res.returncode}): {(res.stderr or res.stdout).strip()}"
            )
        return check_wasm(out.read_bytes())


def build_page(certs, wasm, prefix, suffix):
    bundle = {
        "certificates": [
            {
                "path": rel,
                "bytes": len(raw),
                "meta": meta,
                "body": base64.b64encode(compressed_certificate(raw)).decode("ascii"),
            }
            for rel, raw, meta in certs
        ],
        "wasm": {
            "body": base64.b64encode(wasm).decode("ascii"),
            "sha256": sha256(wasm),
        },
    }
    payload = json.dumps(bundle, ensure_ascii=True, separators=(",", ":"))
    require("</script" not in payload.lower(), "bundle JSON contains </script")
    return (prefix + payload + suffix).encode("utf-8")


def write_atomic(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=".bounds.", suffix=".tmp", dir=path.parent)
    try:
        with os.fdopen(fd, "wb") as fh:
            fh.write(data)
        os.chmod(tmp, 0o644)
        os.replace(tmp, path)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


def check_page(out_path, wasm_arg):
    """Verify existing HTML against sources, decompressed certs, and Wasm hash."""
    prefix, suffix = render_shell()
    certs = load_certs()
    existing = read_bytes(out_path, str(out_path)).decode("utf-8")
    require(
        len(existing) >= len(prefix) + len(suffix)
        and existing.startswith(prefix)
        and existing.endswith(suffix),
        "HTML template, styles, scripts, or LICENSE differ from sources",
    )
    payload = existing[len(prefix) : len(existing) - len(suffix)]
    require("</script" not in payload.lower(), "bundle JSON contains </script")
    bundle = parse_json(payload)
    require(
        isinstance(bundle, dict) and set(bundle.keys()) == {"certificates", "wasm"},
        "unexpected bundle keys",
    )

    wobj = bundle["wasm"]
    require(
        isinstance(wobj, dict) and set(wobj.keys()) == {"body", "sha256"},
        "unexpected wasm keys",
    )
    wasm = check_wasm(decode_b64(wobj["body"], "wasm.body"))
    wsha = wobj["sha256"]
    require(
        isinstance(wsha, str) and bool(HEX64.fullmatch(wsha)) and sha256(wasm) == wsha,
        "wasm sha256 mismatch",
    )
    if wasm_arg is not None:
        require(
            wasm == check_wasm(read_bytes(wasm_arg, str(wasm_arg))),
            "embedded Wasm differs from --wasm",
        )

    got_certs = bundle["certificates"]
    require(
        isinstance(got_certs, list) and len(got_certs) == len(certs),
        "certificate count mismatch",
    )
    for got, (rel, raw, meta) in zip(got_certs, certs):
        require(
            isinstance(got, dict)
            and set(got.keys()) == {"path", "bytes", "meta", "body"},
            f"bad fields: {rel}",
        )
        require(got["path"] == rel, f"certificate path/order mismatch: expected {rel}")
        require(
            type(got["bytes"]) is int and got["bytes"] == len(raw),
            f"size mismatch: {rel}",
        )
        require(exact_eq(got["meta"], meta), f"manifest metadata mismatch: {rel}")
        try:
            plain = gzip.decompress(decode_b64(got["body"], f"{rel}.body"))
        except (OSError, EOFError, zlib.error) as exc:
            raise ValueError(f"invalid gzip payload: {rel}") from exc
        require(plain == raw, f"decompressed certificate mismatch: {rel}")
    return wsha


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    mode = p.add_mutually_exclusive_group()
    mode.add_argument(
        "--check", action="store_true", help="rebuild and compare bytes without writing"
    )
    mode.add_argument(
        "--check-page",
        action="store_true",
        help="verify existing HTML without compiling",
    )
    p.add_argument("--zig", help="path or command name for the Zig compiler")
    p.add_argument(
        "--wasm", type=Path, help="precompiled expanded.wasm instead of compiling"
    )
    p.add_argument("--output", type=Path, default=DEFAULT_OUT, help="output HTML path")
    args = p.parse_args(argv)
    if args.zig and (args.wasm or args.check_page):
        p.error("--zig cannot be combined with --wasm or --check-page")
    try:
        if args.check_page:
            print(
                f"OK (page verified; wasm sha256={check_page(args.output, args.wasm)})"
            )
            return 0
        prefix, suffix = render_shell()
        certs = load_certs()
        wasm = (
            check_wasm(read_bytes(args.wasm, str(args.wasm)))
            if args.wasm
            else compile_wasm(args.zig)
        )
        rendered = build_page(certs, wasm, prefix, suffix)
        if args.check:
            require(
                read_bytes(args.output, str(args.output)) == rendered,
                "existing page differs from rebuilt output",
            )
            print(f"OK (matches rebuilt output; {len(rendered)} bytes)")
            return 0
        write_atomic(args.output, rendered)
        print(
            f"Wrote {args.output} ({len(rendered)} bytes, wasm sha256={sha256(wasm)})"
        )
        return 0
    except (
        ValueError,
        FileNotFoundError,
        RuntimeError,
        OSError,
        UnicodeDecodeError,
        json.JSONDecodeError,
    ) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
