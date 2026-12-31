"""Pack the two certificate files and the browser verifier into one offline page."""

import argparse
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SLOT = "<!--SCRIPTS-->"


def certificate(path, marks):
    text = path.read_bytes().decode("utf-8")
    # The page rechecks all fields and calculates its own result on opening.
    # This guard only prevents accidentally interchanging the two files.
    obj = json.loads(text)
    if type(obj) is not dict or obj.get("marks") != marks:
        raise ValueError(f"{path} must contain a {marks}-mark witness")
    return text


def script(body):
    if re.search(r"</script", body, re.IGNORECASE):
        raise ValueError("Inline JS contains the closing tag of a script element")
    return "<script>\n" + body.rstrip() + "\n</script>"


def assemble(t6, t7):
    shell = (HERE / "shell.html").read_text(encoding="utf-8")
    if shell.count(SLOT) != 1:
        raise ValueError(f"Expected one {SLOT} slot in shell.html")

    # Encode the source text (including newlines) as a string. The JS parser
    # never sees the witness weights as floating-point literals.
    texts = {6: certificate(t6, 6), 7: certificate(t7, 7)}
    payload = json.dumps(texts, ensure_ascii=True, separators=(",", ":"))
    payload = payload.replace("<", r"\u003c")
    scripts = [script("globalThis.witnesses = " + payload + ";")]
    for name in ("exact.js", "ui.js"):
        scripts.append(script((HERE / name).read_text(encoding="utf-8")))
    return shell.replace(SLOT, "\n".join(scripts)).encode("utf-8")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    for t in (6, 7):
        source = ROOT / "certificates" / f"t{t}" / "lower.json"
        p.add_argument(f"--t{t}", default=source, type=Path)
    p.add_argument("--out", default=ROOT / "docs" / "index.html", type=Path)
    p.add_argument(
        "--check",
        action="store_true",
        help="Check the page byte for byte without writing it",
    )
    args = p.parse_args()
    page = assemble(args.t6, args.t7)
    if args.check:
        if not args.out.is_file() or args.out.read_bytes() != page:
            p.error(
                f"Missing or stale page at {args.out}. Run build.py to regenerate it."
            )
        print(f"Up to date ({len(page)} bytes)")
    else:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_bytes(page)
        print(f"Wrote {args.out} ({len(page)} bytes)")


if __name__ == "__main__":
    main()
