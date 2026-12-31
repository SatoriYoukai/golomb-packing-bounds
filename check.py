#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
"""Check exact Golomb ruler density certificates with the standard library."""

import argparse
import hashlib
import json
import math
import os
import subprocess
import time
from collections import defaultdict
from fractions import Fraction
from itertools import combinations
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DEFAULT_EXE = ROOT / ("minimum.exe" if os.name == "nt" else "minimum")
SCALE = 10**9


def require(test, message):
    if not test:
        raise ValueError(message)


def unique(pairs):
    obj = dict(pairs)
    require(len(pairs) == len(obj), "duplicate JSON key")
    return obj


def decode(raw):
    def reject(_):
        raise ValueError("only integer JSON numbers are supported")

    return json.loads(
        raw.decode("utf-8"),
        object_pairs_hook=unique,
        parse_constant=reject,
        parse_float=reject,
    )


def bounded(x, low, high, name):
    require(type(x) is int and low <= x <= high, f"invalid {name}")
    return x


def lower(data):
    """Add the individual pair kernels directly, then maximize each quadratic."""
    require(
        type(data) is dict and set(data) == {"marks", "span", "patterns"},
        "expected marks, span, patterns",
    )
    t = bounded(data["marks"], 6, 7, "number of marks")
    n = bounded(data["span"], 1, 10**6, "span")
    rows = data["patterns"]
    require(type(rows) is list and 0 < len(rows) <= 8192, "bad number of rows")
    polynomials = defaultdict(lambda: [0, 0, 0])
    total = 0
    for row in rows:
        require(type(row) is dict and set(row) == {"pattern", "weight"}, "bad row")
        r = bounded(row["weight"], 1, 10**40, "weight")
        total += r
        b = row["pattern"]
        require(type(b) is list and len(b) == t, "bad pattern length")
        for mark in b:
            bounded(mark, 0, n, "mark")
        require(b[0] == 0 and b == sorted(b), "wrong mark order or origin")
        full = b[-1] == n
        require(not full or (b[1] > 0 and b[-2] < n), "repeated full-span endpoint")
        for i, j in combinations(range(t), 2):
            d = b[j] - b[i]
            # Intervals have local variable x in [0,1]. Add coefficients of
            # 1, x, x^2. At zero or full span the one-sided linear hat doubles.
            if d == 0:
                polynomials[0][0] += 2 * r
                polynomials[0][1] -= 2 * r
            elif d == n:
                polynomials[n - 1][1] += 2 * r
            elif full and (i == 0 or j == t - 1):
                # A link to a sorted endpoint has kernels 2x-x^2 and (1-x)^2.
                polynomials[d - 1][1] += 2 * r
                polynomials[d - 1][2] -= r
                polynomials[d][0] += r
                polynomials[d][1] -= 2 * r
                polynomials[d][2] += r
            else:
                polynomials[d - 1][1] += r
                polynomials[d][0] += r
                polynomials[d][1] -= r
    peak, where = Fraction(0), Fraction(0)
    max_knot = 0
    for k, (a, b, c) in sorted(polynomials.items()):
        candidates = [
            (Fraction(a), Fraction(k)),
            (Fraction(a + b + c), Fraction(k + 1)),
        ]
        max_knot = max(max_knot, a, a + b + c)
        if c < 0 and 0 < b < -2 * c:
            x = Fraction(-b, 2 * c)
            candidates.append((a + x * (b + c * x), k + x))
        for value, point in candidates:
            if value > peak:
                peak, where = value, point
    require(peak > 0, "zero load")
    ratio = math.comb(t, 2) * total / (n * peak)
    return {
        "kind": "lower",
        "marks": t,
        "grid": n,
        "rows": len(rows),
        "total_weight": total,
        "peak": str(peak),
        "peak_at": str(where),
        "max_knot": max_knot,
        "coverage": str(ratio),
        "floor_ppb": math.floor(SCALE * ratio),
    }


def upper(data, exe=DEFAULT_EXE, reversal=True):
    """Use the integer box search and recompute its attaining sum in Python."""
    require(
        type(data) is dict and set(data) == {"marks", "grid", "prices"},
        "expected marks, grid, prices",
    )
    t = bounded(data["marks"], 6, 7, "number of marks")
    n = bounded(data["grid"], 1, 4096, "price grid")
    w = data["prices"]
    require(type(w) is list and len(w) == n + 1, "wrong price count")
    for v in w:
        bounded(v, 0, (2**63 - 1) // (128 * (n + 1)), "price")
    command = [str(Path(exe).resolve())]
    if not reversal:
        command.append("--no-reversal")
    raw = f"{t} {n}\n" + " ".join(map(str, w)) + "\n"
    output = subprocess.run(
        command, input=raw, text=True, stdout=subprocess.PIPE, check=True
    ).stdout.splitlines()
    require(len(output) == 3, "unexpected minimum program output")
    value = int(output[0])
    arg = list(map(int, output[1].split()))
    levels = list(map(int, output[2].split()))
    require(
        len(arg) == t and arg == sorted(arg) and arg[0] == 0 and arg[-1] <= n,
        "invalid minimizer",
    )
    require(value == sum(w[v - u] for u, v in combinations(arg, 2)), "minimum mismatch")
    require(value > 0, "zero minimum yields no bound")
    ratio = Fraction(math.comb(t, 2) * (2 * sum(w) - w[0] - w[-1]), 2 * n * value)
    return {
        "kind": "upper",
        "marks": t,
        "grid": n,
        "minimum": value,
        "attained": arg,
        "boxes": sum(levels),
        "all_patterns": math.comb(n + t - 1, t - 1),
        "coverage": str(ratio),
        "floor_ppb": math.floor(SCALE * ratio),
        "ceil_ppb": math.ceil(SCALE * ratio),
    }


def check(path, exe=DEFAULT_EXE, reversal=True):
    require(path.is_file(), "expected a regular file")
    with path.open("rb") as stream:
        raw = stream.read(1024**2 + 1)
    require(len(raw) <= 1024**2, "expected a file of at most one MiB")
    data = decode(raw)
    require(type(data) is dict, "expected an object")
    result = lower(data) if "patterns" in data else upper(data, exe, reversal)
    result["sha256"] = hashlib.sha256(raw).hexdigest()
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "files", nargs="*", type=Path, help="optional JSON certificates"
    )
    parser.add_argument(
        "--lower-only", action="store_true", help="skip bundled upper bounds"
    )
    parser.add_argument("--binary", type=Path, default=DEFAULT_EXE)
    parser.add_argument(
        "--no-reversal", action="store_true", help="check both orientations"
    )
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    files = args.files or [
        ROOT / "certificates" / f"t{t}" / f"{kind}.json"
        for t in (6, 7)
        for kind in (["lower"] if args.lower_only else ["lower", "upper"])
    ]
    manifest = {} if args.files else decode((ROOT / "manifest.json").read_bytes())
    results = []
    for path in files:
        started = time.perf_counter()
        item = check(path, args.binary, not args.no_reversal)
        elapsed = time.perf_counter() - started
        if not args.files:
            expected = manifest[path.relative_to(ROOT).as_posix()]
            for field, value in expected.items():
                require(item[field] == value, f"{path.name} mismatch for {field}")
        results.append(item)
        if not args.json:
            t, kind = item["marks"], item["kind"]
            rounding = "floor_ppb" if kind == "lower" else "ceil_ppb"
            print(
                f"t={t} {kind}  {item['coverage']}  {rounding}={item[rounding]}  {elapsed:.3f}s",
                flush=True,
            )
    if args.json:
        print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
