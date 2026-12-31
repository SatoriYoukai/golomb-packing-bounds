"""Exact verification of a seven-mark mixture, using only Python's standard library."""
from __future__ import annotations

import argparse
from fractions import Fraction
import hashlib
import json
from pathlib import Path

MAX_BYTES = 1 << 20
SCALE = 10**9


def _object(items):
    obj = dict(items)
    if len(obj) != len(items):
        raise ValueError("duplicate JSON field")
    return obj


def read(path):
    path = Path(path)
    with path.open("rb") as stream:
        raw = stream.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise ValueError("certificate exceeds one MiB")
    return json.loads(raw.decode("utf-8"), object_pairs_hook=_object)


def _integer(x, lo, hi):
    if type(x) is not int or not lo <= x <= hi:
        raise ValueError("integer out of range")
    return x


def evaluate(doc):
    if not isinstance(doc, dict) or set(doc) != {"marks", "span", "patterns"}:
        raise ValueError("incorrect document fields")
    _integer(doc["marks"], 7, 7)
    n = _integer(doc["span"], 1, 10**6)
    rows = doc["patterns"]
    if not isinstance(rows, list) or not 1 <= len(rows) <= 8192:
        raise ValueError("incorrect number of patterns")

    knots, links = [0] * (n + 1), [0] * (n + 1)
    mass = 0
    for row in rows:
        if not isinstance(row, dict) or set(row) != {"weight", "pattern"}:
            raise ValueError("incorrect row fields")
        w = _integer(row["weight"], 1, 10**40)
        b = row["pattern"]
        if not isinstance(b, list) or len(b) != 7:
            raise ValueError("expected seven marks")
        for x in b:
            _integer(x, 0, n)
        if b != sorted(b) or b[0]:
            raise ValueError("marks must be ordered from zero")
        if b[-1] == n:
            if not b[1] or b[5] == n:
                raise ValueError("full-span endpoints must be simple")
            for x in b[1:6]:
                links[x] += w
                links[n - x] += w
        mass += w
        for i in range(1, 7):
            for j in range(i):
                gap = b[i] - b[j]
                knots[gap] += 2 * w if gap in (0, n) else w

    # With y = 2x - 1, the load on interval i is
    # (a + b)/2 + (b - a)y/2 + q(1 - y^2)/4, for -1 <= y <= 1.
    # Its stationary point is a strict interior maximum iff q > |b - a|.
    num, den = max(knots), 1
    at = Fraction(knots.index(num))
    for i in range(n):
        a, b = knots[i], knots[i + 1]
        q = links[i + 1] - links[i]
        if q > abs(b - a):
            v = 2 * q * (a + b) + q * q + (b - a) ** 2
            if v * den > 4 * q * num:
                num, den = v, 4 * q
                at = i + Fraction(q + b - a, 2 * q)
    peak = Fraction(num, den)
    ratio = Fraction(21 * mass * den, n * num)
    return ratio, peak, at, mass


def audit(path):
    doc = read(path)
    coverage, peak, at, mass = evaluate(doc)
    return {
        "marks": 7,
        "span": doc["span"],
        "rows": len(doc["patterns"]),
        "total_weight": mass,
        "peak_load": str(peak),
        "peak_at": str(at),
        "coverage": str(coverage),
        "metric_value": coverage.numerator * SCALE // coverage.denominator,
        "sha256": hashlib.sha256(Path(path).read_bytes()).hexdigest(),
    }


def self_test():
    b = [0, 1, 1, 2, 2, 2, 3]
    example = {"marks": 7, "span": 3, "patterns": [{"pattern": b, "weight": 1}]}
    if evaluate(example)[0] != Fraction(5, 8):
        raise ValueError("interior maximum test failed")
    for bad in (
        dict(example, span=True),
        dict(example, patterns=[]),
        dict(example, patterns=[{"pattern": b, "weight": 0}]),
        dict(example, patterns=[{"pattern": [0, 0, 1, 1, 2, 2, 3], "weight": 1}]),
    ):
        try:
            evaluate(bad)
        except ValueError:
            continue
        raise ValueError("failed rejection test")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("witness", type=Path, nargs="?",
                        default=Path(__file__).resolve().parents[2] / "certificates/t7/lower.json")
    parser.add_argument("--expect", type=int)
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        print("OK")
    else:
        result = audit(args.witness)
        if args.expect is not None and result["metric_value"] != args.expect:
            raise SystemExit("Unexpected score")
        print(json.dumps(result, indent=2))
