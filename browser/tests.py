#!/usr/bin/env python3
"""Concise auditable regression suite for the Golomb ruler packing verifier."""

from __future__ import annotations

import argparse
import json
import math
import random
import re
import shutil
import subprocess
import sys
import tempfile
from fractions import Fraction
from pathlib import Path
from typing import Any

MAX_BYTES, MAX_ROWS, MAX_SPAN, MAX_WEIGHT, SCALE = (
    1024 * 1024,
    8192,
    10**6,
    10**40,
    10**9,
)
CJK_RE = re.compile(r"[\u4e00-\u9fff]")

NODE_RUNNER = r"""'use strict';
const fs = require('fs'), vm = require('vm');
vm.runInThisContext(fs.readFileSync(process.argv[1], 'utf8'), { filename: process.argv[1] });
if (!globalThis.Golomb || typeof globalThis.Golomb.verify !== 'function') { console.error('Golomb.verify missing'); process.exit(2); }
const frac = (k, f, e) => (!f || typeof f.n !== 'bigint' || typeof f.d !== 'bigint') ? (e.push(`${k} bad frac`), null) : [f.n.toString(), f.d.toString()];
const mapOut = (k, m, e) => {
  if (!(m instanceof Map)) { e.push(`${k} not Map`); return null; }
  const out = [];
  for (const [key, val] of m.entries()) {
    if (typeof key !== 'number' || !Number.isInteger(key) || typeof val !== 'bigint') { e.push(`${k} bad entry`); break; }
    out.push([key, val.toString()]);
  }
  return out;
};
const chunks = [];
process.stdin.on('data', c => chunks.push(c));
process.stdin.on('end', () => {
  for (const line of Buffer.concat(chunks).toString('utf8').split(/\r?\n/)) {
    if (!line) continue;
    const req = JSON.parse(line);
    let out;
    try {
      const r = req.lang === undefined ? globalThis.Golomb.verify(req.text) : globalThis.Golomb.verify(req.text, req.lang);
      const te = [];
      if (!r || typeof r !== 'object' || Array.isArray(r)) te.push('not plain object');
      for (const k of ['marks', 'span', 'pairs', 'k', 'score'])
        if (typeof r[k] !== 'number' || !Number.isInteger(r[k])) te.push(`${k} not int Number`);
      if (typeof r.mass !== 'bigint') te.push('mass not BigInt');
      if (!Array.isArray(r.patterns)) te.push('patterns not Array');
      else if (r.patterns.some(p => !p || !Array.isArray(p.pattern) || typeof p.weight !== 'bigint' ||
          p.pattern.some(v => typeof v !== 'number' || !Number.isInteger(v)))) te.push('patterns bad shape');
      out = { id: req.id, ok: true, te, marks: r.marks, span: r.span, pairs: r.pairs, k: r.k, score: r.score,
        mass: typeof r.mass === 'bigint' ? r.mass.toString() : null, nrows: Array.isArray(r.patterns) ? r.patterns.length : -1,
        L: mapOut('L', r.L, te), A: mapOut('A', r.A, te), peak: frac('peak', r.peak, te), x: frac('x', r.x, te), coverage: frac('coverage', r.coverage, te) };
    } catch (e) { out = { id: req.id, ok: false, is_err: e instanceof Error, msg: e?.message ?? String(e) }; }
    process.stdout.write(JSON.stringify(out) + '\n');
  }
});"""


def eval_q(L: dict[int, int], A: dict[int, int], k: int, x: Fraction) -> Fraction:
    return (
        (1 - x) * L.get(k, 0)
        + x * L.get(k + 1, 0)
        + x * (1 - x) * (A.get(k + 1, 0) - A.get(k, 0))
    )


def oracle_verify(
    marks: int, span: int, rows: list[tuple[tuple[int, ...], int]]
) -> dict[str, Any]:
    """Independent piecewise-quadratic kernel oracle with exact conservation check."""
    pairs, mass = math.comb(marks, 2), 0
    poly: dict[int, list[int]] = {}
    L: dict[int, int] = {}
    A: dict[int, int] = {}

    def add_p(k: int, c0: int, c1: int, c2: int) -> None:
        v = poly.get(k)
        if v is None:
            poly[k] = [c0, c1, c2]
        else:
            v[0] += c0
            v[1] += c1
            v[2] += c2

    for pat, w in rows:
        mass += w
        full = pat[-1] == span
        for i in range(marks):
            for j in range(i + 1, marks):
                g = pat[j] - pat[i]
                L[g] = L.get(g, 0) + w
                if full and i == 0 and j == marks - 1:
                    add_p(span - 1, 0, 2 * w, 0)
                elif full and (i == 0 or j == marks - 1):
                    A[g] = A.get(g, 0) + w
                    add_p(g - 1, 0, 2 * w, -w)
                    add_p(g, w, -2 * w, w)
                elif g == 0:
                    add_p(0, 2 * w, -2 * w, 0)
                else:
                    add_p(g - 1, 0, w, 0)
                    add_p(g, w, -w, 0)
    if 0 in L:
        L[0] *= 2
    if span in L:
        L[span] *= 2
    peak, integral6 = Fraction(-1, 1), 0
    for k, (c0, c1, c2) in poly.items():
        assert (
            c0 == L.get(k, 0)
            and c0 + c1 + c2 == L.get(k + 1, 0)
            and -c2 == A.get(k + 1, 0) - A.get(k, 0)
        )
        integral6 += 6 * c0 + 3 * c1 + 2 * c2
        peak = max(peak, Fraction(c0, 1), Fraction(c0 + c1 + c2, 1))
        if c2 < 0 and 0 < c1 < -2 * c2:
            peak = max(peak, Fraction(c0, 1) + Fraction(c1 * c1, -4 * c2))
    assert integral6 == 6 * pairs * mass, "integral conservation violated"
    cov = Fraction(pairs * mass, span) / peak
    return {
        "marks": marks,
        "span": span,
        "pairs": pairs,
        "mass": mass,
        "nrows": len(rows),
        "L": L,
        "A": A,
        "peak": peak,
        "coverage": cov,
        "score": (cov.numerator * SCALE) // cov.denominator,
    }


def dump_json(marks: int, span: int, rows: list[tuple[tuple[int, ...], int]]) -> str:
    return json.dumps(
        {
            "marks": marks,
            "span": span,
            "patterns": [{"pattern": list(p), "weight": w} for p, w in rows],
        },
        separators=(",", ":"),
    )


def build_cases(t6_path: Path, t7_path: Path):
    valid: list[tuple[str, str, dict[str, Any], bool]] = []

    def add_v(
        name: str,
        marks: int,
        span: int,
        rows,
        text: str | None = None,
        ref: bool = False,
    ) -> None:
        valid.append(
            (
                name,
                dump_json(marks, span, rows) if text is None else text,
                oracle_verify(marks, span, rows),
                ref,
            )
        )

    for m, wp in ((6, t6_path), (7, t7_path)):
        raw = wp.read_bytes().decode("utf-8")
        doc = json.loads(raw)
        rows = [
            (tuple(int(x) for x in r["pattern"]), int(r["weight"]))
            for r in doc["patterns"]
        ]
        assert int(doc["marks"]) == m, f"{wp}: expected marks={m}, got {doc['marks']}"
        add_v(f"witness_t{m}", m, int(doc["span"]), rows, text=raw, ref=True)
        if m == 6 and all(w * 3 <= MAX_WEIGHT for _, w in rows):
            srows = [(p, w * 3) for p, w in rows]
            stxt = dump_json(m, int(doc["span"]), srows)
            if len(stxt.encode("utf-8")) <= MAX_BYTES:
                add_v("witness_t6_x3", m, int(doc["span"]), srows, text=stxt)

    base = dump_json(6, 2, [((0, 1, 1, 1, 1, 2), 1)])
    crlf = '{\r\n  "\\u006darks": 6,\r\n  "span": 2,\r\n  "patterns": [{"pattern":[0,1,1,1,1,2],"weight":7}]\r\n}\r\n'
    srows = [((0, 1, 2, 3, 4, 5), 3), ((0, 2, 2, 3, 3, 5), 11)]
    add_v("readme6_interior", 6, 2, [((0, 1, 1, 1, 1, 2), 1)], ref=True)
    add_v("readme7_interior", 7, 3, [((0, 1, 1, 2, 2, 2, 3), 1)], ref=True)
    add_v("span1_zeros_t6", 6, 1, [((0, 0, 0, 0, 0, 0), 1)], ref=True)
    add_v("golomb_end_peak_t6", 6, 31, [((0, 1, 3, 7, 15, 31), 3)], ref=True)
    add_v(
        "nonzero_Ak_interior",
        6,
        5,
        [((0, 1, 2, 3, 4, 5), 1), ((0, 2, 2, 3, 3, 5), 10)],
        ref=True,
    )
    add_v(
        "repeated_rows_1e40",
        6,
        2,
        [((0, 1, 1, 1, 1, 2), MAX_WEIGHT), ((0, 1, 1, 1, 1, 2), (1 << 53) + 1)],
        ref=True,
    )
    add_v(
        "score_floor_trap_t6",
        6,
        3,
        [((0, 0, 0, 0, 0, 0), 1), ((0, 1, 1, 2, 2, 2), 10**20)],
        ref=True,
    )
    add_v(
        "score_floor_trap_t7",
        7,
        7,
        [((0, 0, 0, 0, 0, 0, 0), 1), ((0, 0, 0, 1, 1, 1, 2), 10**20)],
        ref=True,
    )
    add_v(
        "huge_span_1e6",
        6,
        MAX_SPAN,
        [((0, 500_000, 500_000, 500_000, 500_000, MAX_SPAN), MAX_WEIGHT)],
        ref=True,
    )
    add_v(
        "row_cap_8192",
        6,
        2,
        [((0, 1, 1, 1, 1, 2), 1) for _ in range(MAX_ROWS)],
        ref=True,
    )
    add_v(
        "exact_1MiB",
        6,
        2,
        [((0, 1, 1, 1, 1, 2), 1)],
        text=base + " " * (MAX_BYTES - len(base)),
        ref=True,
    )
    add_v("crlf_escaped_key", 6, 2, [((0, 1, 1, 1, 1, 2), 7)], text=crlf, ref=True)
    add_v("scale_base", 6, 5, srows)
    add_v("scale_big", 6, 5, [(p, w * (10**35 + 123456789)) for p, w in srows])

    rng = random.Random(20260101)
    for m in (6, 7):
        for i in range(3):
            span = rng.randint(2, 16) if i < 2 else MAX_SPAN
            rlist = [
                (
                    (0, *sorted(rng.randint(1, span - 1) for _ in range(m - 2)), span)
                    if j == 0 or rng.random() < 0.6
                    else (0, *sorted(rng.randint(0, span - 1) for _ in range(m - 1))),
                    rng.randint(1, 20)
                    if j % 2 == 0
                    else rng.randint(10**25, MAX_WEIGHT),
                )
                for j in range(rng.randint(1, 6))
            ]
            add_v(f"rand_t{m}_{i}", m, span, rlist, ref=(i == 0))

    p6, p7 = "[0,1,1,1,1,2]", "[0,1,1,2,2,2,3]"
    r8193 = ",".join(
        '{"pattern":[0,0,0,0,0,0],"weight":1}' for _ in range(MAX_ROWS + 1)
    )
    invalid: list[tuple[str, str, int | None]] = [
        ("empty", "", 6),
        (
            "trailing_comma",
            f'{{"marks":6,"span":2,"patterns":[{{"pattern":{p6},"weight":1}}],}}',
            6,
        ),
        ("trailing_garbage", base + " 0", 6),
        (
            "leading_zero",
            f'{{"marks":6,"span":02,"patterns":[{{"pattern":{p6},"weight":1}}]}}',
            6,
        ),
        (
            "control_char",
            '{"marks\x07":6,"span":2,"patterns":[{"pattern":[0,1,1,1,1,2],"weight":1}]}',
            6,
        ),
        (
            "float_weight",
            f'{{"marks":6,"span":2,"patterns":[{{"pattern":{p6},"weight":1.0}}]}}',
            6,
        ),
        (
            "sci_weight",
            f'{{"marks":6,"span":2,"patterns":[{{"pattern":{p6},"weight":1e2}}]}}',
            6,
        ),
        (
            "dup_key_escaped",
            f'{{"marks":6,"\\u006darks":6,"span":2,"patterns":[{{"pattern":{p6},"weight":1}}]}}',
            6,
        ),
        (
            "dup_row_escaped",
            f'{{"marks":6,"span":2,"patterns":[{{"pattern":{p6},"weight":1,"\\u0077eight":2}}]}}',
            6,
        ),
        (
            "extra_proto",
            f'{{"marks":6,"span":2,"__proto__":1,"patterns":[{{"pattern":{p6},"weight":1}}]}}',
            6,
        ),
        (
            "bool_weight",
            f'{{"marks":6,"span":2,"patterns":[{{"pattern":{p6},"weight":true}}]}}',
            6,
        ),
        (
            "marks_8",
            '{"marks":8,"span":2,"patterns":[{"pattern":[0,1,1,1,1,1,1,2],"weight":1}]}',
            7,
        ),
        (
            "span_over_max",
            f'{{"marks":6,"span":{MAX_SPAN + 1},"patterns":[{{"pattern":[0,1,2,3,4,5],"weight":1}}]}}',
            6,
        ),
        ("empty_patterns", '{"marks":6,"span":2,"patterns":[]}', 6),
        ("row_cap_8193", f'{{"marks":6,"span":2,"patterns":[{r8193}]}}', 6),
        ("size_over_1MiB", base + " " * (MAX_BYTES - len(base) + 1), 6),
        (
            "unsorted_marks",
            '{"marks":6,"span":5,"patterns":[{"pattern":[0,2,1,3,4,5],"weight":1}]}',
            6,
        ),
        (
            "full_rep_zero_t6",
            '{"marks":6,"span":5,"patterns":[{"pattern":[0,0,1,2,3,5],"weight":1}]}',
            6,
        ),
        (
            "full_rep_end_t7",
            '{"marks":7,"span":5,"patterns":[{"pattern":[0,1,2,3,4,5,5],"weight":1}]}',
            7,
        ),
        (
            "weight_over_max",
            f'{{"marks":7,"span":3,"patterns":[{{"pattern":{p7},"weight":{MAX_WEIGHT + 1}}}]}}',
            7,
        ),
    ]
    return valid, invalid


def check_reduced(name: str, pair: Any) -> tuple[Fraction | None, str | None]:
    if not isinstance(pair, list) or len(pair) != 2:
        return None, f"{name} missing"
    n, d = int(pair[0]), int(pair[1])
    return (
        (None, f"{name} {n}/{d} not reduced")
        if d <= 0 or math.gcd(abs(n), d) != 1
        else (Fraction(n, d), None)
    )


def run_ref(ref_path: Path, raw_bytes: bytes) -> tuple[bool, int | None]:
    with tempfile.TemporaryDirectory(prefix="golomb_chk_") as td:
        p = Path(td) / "case.json"
        p.write_bytes(raw_bytes)
        proc = subprocess.run(
            [sys.executable, str(ref_path), str(p)], capture_output=True, check=False
        )
    if proc.returncode == 0:
        data = json.loads(proc.stdout.decode("utf-8"))
        return data.get("verified") is True, data.get("metric_value")
    return False, None


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Concise cross-test suite for exact.js.")
    for flag, req in (
        ("--js", True),
        ("--t6", True),
        ("--t7", True),
        ("--ref6", False),
        ("--ref7", False),
    ):
        ap.add_argument(flag, type=Path, required=req, default=None)
    args = ap.parse_args(argv)
    for lbl, p in (
        ("--js", args.js),
        ("--t6", args.t6),
        ("--t7", args.t7),
        ("--ref6", args.ref6),
        ("--ref7", args.ref7),
    ):
        if p is not None and not p.is_file():
            print(f"ERROR: {lbl} not found: {p}", file=sys.stderr)
            return 2
    node = shutil.which("node")
    if not node:
        print("ERROR: Node 18+ is required for verification.", file=sys.stderr)
        return 2
    ver = (
        subprocess.run([node, "--version"], capture_output=True, check=False)
        .stdout.decode("utf-8", "replace")
        .strip()
    )
    m = re.match(r"v(\d+)", ver)
    if not m or int(m.group(1)) < 18:
        print(f"ERROR: Node 18+ required, found {ver!r}", file=sys.stderr)
        return 2
    valid, invalid = build_cases(args.t6, args.t7)
    reqs = [
        {"id": f"v:{i}", "text": txt, **({"lang": "en"} if i % 2 else {})}
        for i, (_, txt, _, _) in enumerate(valid)
    ]
    for i, (_, txt, _) in enumerate(invalid):
        reqs.extend(
            [
                {"id": f"ie:{i}", "text": txt, "lang": "en"},
                {"id": f"iz:{i}", "text": txt, "lang": "zh"},
            ]
        )
    proc = subprocess.run(
        [node, "-e", NODE_RUNNER, str(args.js)],
        input=("\n".join(json.dumps(r) for r in reqs) + "\n").encode("utf-8"),
        capture_output=True,
        check=False,
    )
    if proc.returncode != 0:
        print(
            f"ERROR: Node exited {proc.returncode}: {proc.stderr.decode('utf-8', 'replace').strip()}",
            file=sys.stderr,
        )
        return 1
    resps = {
        it["id"]: it
        for ln in proc.stdout.decode("utf-8").splitlines()
        if ln.strip()
        for it in [json.loads(ln)]
    }
    if len(resps) != len(reqs):
        print(
            f"ERROR: expected {len(reqs)} Node results, got {len(resps)}",
            file=sys.stderr,
        )
        return 1

    fails: list[str] = []
    for i, (name, _, exp, _) in enumerate(valid):
        r = resps[f"v:{i}"]
        if not r.get("ok"):
            fails.append(f"valid/{name}: threw {r.get('msg')!a}")
            continue
        if r.get("te"):
            fails.append(f"valid/{name}: {'; '.join(r['te'])}")
            continue
        for k in ("marks", "span", "pairs", "score", "nrows"):
            if r[k] != exp[k]:
                fails.append(f"valid/{name}: {k}={r[k]} != {exp[k]}")
        if int(r["mass"]) != exp["mass"]:
            fails.append(f"valid/{name}: mass mismatch")
        for mn in ("L", "A"):
            jm = {int(k): int(v) for k, v in r[mn]}
            if any(jm.get(k, 0) != exp[mn].get(k, 0) for k in set(jm) | set(exp[mn])):
                fails.append(f"valid/{name}: map {mn} mismatch")
        for fn in ("peak", "coverage"):
            fv, fe = check_reduced(fn, r[fn])
            if fe or fv != exp[fn]:
                fails.append(f"valid/{name}: {fe or f'{fn}={fv} != {exp[fn]}'}")
        xv, xe = check_reduced("x", r["x"])
        if (
            xe
            or not (0 <= r["k"] < exp["span"])
            or not (Fraction(0) <= xv <= Fraction(1))
        ):
            fails.append(f"valid/{name}: bad argmax ({r['k']}, {xv}) {xe or ''}")
        elif eval_q(exp["L"], exp["A"], r["k"], xv) != exp["peak"]:
            fails.append(f"valid/{name}: Q({r['k']}+{xv}) != peak {exp['peak']}")

    for i, (name, _, _) in enumerate(invalid):
        re_en, re_zh = resps[f"ie:{i}"], resps[f"iz:{i}"]
        if (
            re_en.get("ok")
            or not re_en.get("is_err")
            or not str(re_en.get("msg", "")).strip()
        ):
            fails.append(f"invalid/{name}[en]: bad rejection ({re_en!a})")
        if (
            re_zh.get("ok")
            or not re_zh.get("is_err")
            or not CJK_RE.search(str(re_zh.get("msg", "")))
        ):
            fails.append(f"invalid/{name}[zh]: bad localized rejection ({re_zh!a})")

    ref_checked = 0
    for m_id, ref_p in ((6, args.ref6), (7, args.ref7)):
        if ref_p is None:
            continue
        for name, txt, exp, use_ref in valid:
            if use_ref and exp["marks"] == m_id:
                ok, sc = run_ref(ref_p, txt.encode("utf-8"))
                ref_checked += 1
                if not ok or sc != exp["score"]:
                    fails.append(
                        f"ref{m_id}/{name}: ok={ok} score={sc} != {exp['score']}"
                    )
        for name, txt, rm in invalid:
            if rm == m_id:
                ok, _ = run_ref(ref_p, txt.encode("utf-8"))
                ref_checked += 1
                if ok:
                    fails.append(f"ref{m_id}/invalid/{name}: accepted")

    print(
        f"Node {ver} | valid={len(valid)} | invalid={len(invalid)} (en+zh) | ref={ref_checked}"
    )
    for name, _, exp, _ in valid:
        if name in ("witness_t6", "witness_t7"):
            print(
                f"  {name}: span={exp['span']} rows={exp['nrows']} peak={exp['peak']} cov={exp['coverage']} score={exp['score']}"
            )
    if fails:
        print(f"FAIL ({len(fails)}):")
        for msg in fails[:25]:
            print(f"  - {msg}")
        return 1
    print("PASS")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
