# SPDX-License-Identifier: Apache-2.0
"""Independent exact verifier for expanded six- and seven-mark grid certificates.

Accumulate pair kernels in the power basis on individual intervals.
Here the input caps are 64 MiB and 500,000 rows. All other bounds are retained.
Usage: python check_extended.py path/to/witness.json [path/to/another.json ...]
"""

import argparse
import hashlib
import json
from collections import defaultdict
from fractions import Fraction
from itertools import combinations
from math import comb
from pathlib import Path


def check_input(data):
    if type(data) is not dict or set(data) != {"marks", "span", "patterns"}:
        raise ValueError("expected marks, span and patterns")
    if type(data["marks"]) is not int or data["marks"] not in (6, 7):
        raise ValueError("expected six or seven marks")
    span = data.get("span")
    if type(span) is not int or not 1 <= span <= 10**6:
        raise ValueError("invalid grid span")
    rows = data.get("patterns")
    if type(rows) is not list or not 1 <= len(rows) <= 500_000:
        raise ValueError("invalid number of rows")
    for row in rows:
        if type(row) is not dict or set(row) != {"pattern", "weight"}:
            raise ValueError("expected a pattern entry")
        marks, weight = row.get("pattern"), row.get("weight")
        if type(weight) is not int or not 1 <= weight <= 10**40:
            raise ValueError("invalid row weight")
        if (
            type(marks) is not list
            or len(marks) != data["marks"]
            or any(type(v) is not int for v in marks)
        ):
            raise ValueError("wrong number or type of coordinates")
        if marks[0] != 0 or marks != sorted(marks) or marks[-1] > span:
            raise ValueError("invalid coordinates")
        if marks[-1] == span and (marks[1] == 0 or marks[-2] == span):
            raise ValueError("full-span row has a repeated endpoint")


def polynomials(data):
    span = data["span"]
    coefficients = defaultdict(lambda: [0, 0, 0])

    def add(k, triple, weight):
        if 0 <= k < span:
            line = coefficients[k]
            for i, value in enumerate(triple):
                line[i] += weight * value

    for row in data["patterns"]:
        marks, weight = row["pattern"], row["weight"]
        full = marks[-1] == span
        for i, j in combinations(range(len(marks)), 2):
            gap = marks[j] - marks[i]
            if gap == 0:
                add(0, (2, -2, 0), weight)
            elif gap == span:
                add(span - 1, (0, 2, 0), weight)
            elif full and (i == 0 or j == len(marks) - 1):
                add(gap - 1, (0, 2, -1), weight)
                add(gap, (1, -2, 1), weight)
            else:
                add(gap - 1, (0, 1, 0), weight)
                add(gap, (1, -1, 0), weight)
    return coefficients


def maxima(coefficients):
    for k, (constant, linear, quadratic) in coefficients.items():
        yield Fraction(constant), Fraction(k)
        yield Fraction(constant + linear + quadratic), Fraction(k + 1)
        if quadratic < 0 and 0 < linear < -2 * quadratic:
            offset = Fraction(-linear, 2 * quadratic)
            yield constant + offset * (linear + quadratic * offset), k + offset


def read(path):
    if not path.is_file():
        raise ValueError("expected a regular file")
    with path.open("rb") as stream:
        raw = stream.read(64 * 1024**2 + 1)
    if len(raw) > 64 * 1024**2:
        raise ValueError("expected a file of at most 64 MiB")

    def reject(value):
        raise ValueError(f"invalid JSON number {value}")

    def unique(pairs):
        obj = dict(pairs)
        if len(obj) != len(pairs):
            raise ValueError("duplicate key")
        return obj

    data = json.loads(
        raw.decode("utf-8"),
        object_pairs_hook=unique,
        parse_float=reject,
        parse_constant=reject,
    )
    check_input(data)
    return raw, data


def audit(path):
    raw, data = read(path)
    coefficients = polynomials(data)
    peaks = list(maxima(coefficients))
    peak = max(value for value, _ in peaks)
    knots = max(value for value, point in peaks if point.denominator == 1)
    locations = sorted({point for value, point in peaks if value == peak})
    rows = data["patterns"]
    total = sum(row["weight"] for row in rows)
    coverage = comb(data["marks"], 2) * total / (data["span"] * peak)
    return {
        "sha256": hashlib.sha256(raw).hexdigest(),
        "bytes": len(raw),
        "marks": data["marks"],
        "span": data["span"],
        "rows": len(rows),
        "unique_rows": len({tuple(row["pattern"]) for row in rows}),
        "total_weight": total,
        "peak": str(peak),
        "peak_locations": list(map(str, locations)),
        "max_knot": str(knots),
        "coverage": str(coverage),
        "ppb": (10**9 * coverage).__floor__(),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("witness", type=Path, nargs="+")
    for path in parser.parse_args().witness:
        print(json.dumps(audit(path), indent=2))
