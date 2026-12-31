"""Exact lower-bound replay for the six-mark weighted-grid certificate."""

import argparse
from fractions import Fraction
from hashlib import sha256
from itertools import combinations
import json
from pathlib import Path


def unique_keys(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key {key}")
        result[key] = value
    return result


def replay(path):
    raw = path.read_bytes()
    if len(raw) > 2**20:
        raise ValueError("file exceeds one MiB")
    witness = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_keys)
    if not isinstance(witness, dict) or witness.keys() != {"marks", "span", "patterns"}:
        raise ValueError("expected marks, span and patterns")
    marks, span, rows = (witness[key] for key in ("marks", "span", "patterns"))
    if type(marks) is not int or marks != 6:
        raise ValueError("marks must equal the integer 6")
    if type(span) is not int or not 1 <= span <= 10**6:
        raise ValueError("span must be an integer in [1, 10^6]")
    if not isinstance(rows, list) or not 1 <= len(rows) <= 8192:
        raise ValueError("expected 1 through 8192 patterns")

    loads = [0] * (span + 1)
    links = [0] * (span + 1)
    total_weight = full_span_rows = 0
    for index, row in enumerate(rows, start=1):
        if not isinstance(row, dict) or row.keys() != {"pattern", "weight"}:
            raise ValueError(f"row {index}: expected pattern and weight")
        pattern, weight = row["pattern"], row["weight"]
        if type(weight) is not int or not 1 <= weight <= 10**40:
            raise ValueError(f"row {index}: weight outside integer bounds")
        if (
            not isinstance(pattern, list)
            or len(pattern) != marks
            or any(type(mark) is not int for mark in pattern)
            or pattern != sorted(pattern)
            or pattern[0] != 0
            or pattern[-1] > span
        ):
            raise ValueError(f"row {index}: invalid grid marks")
        if pattern[-1] == span:
            if pattern[1] == 0 or pattern[-2] == span:
                raise ValueError(f"row {index}: full-span endpoints must be unique")
            full_span_rows += 1
            for mark in pattern[1:-1]:
                links[mark] += weight
                links[span - mark] += weight
        for left, right in combinations(pattern, 2):
            loads[right - left] += weight
        total_weight += weight
    loads[0] *= 2
    loads[span] *= 2

    peak = Fraction(max(loads))
    position = Fraction(loads.index(peak))
    interior_candidates = 0
    for k, (left_load, right_load) in enumerate(zip(loads, loads[1:])):
        q = links[k + 1] - links[k]
        s = right_load - left_load + q
        if 0 < s < 2 * q:
            interior_candidates += 1
            value = left_load + Fraction(s * s, 4 * q)
            if value > peak:
                peak = value
                position = k + Fraction(s, 2 * q)
    coverage = Fraction(15 * total_weight, span) / peak
    score = (10**9 * coverage.numerator) // coverage.denominator
    return {
        "path": str(path),
        "bytes": len(raw),
        "sha256": sha256(raw).hexdigest(),
        "span": span,
        "patterns": len(rows),
        "full_span_rows": full_span_rows,
        "total_weight": total_weight,
        "interior_candidates": interior_candidates,
        "peak": str(peak),
        "peak_position": str(position),
        "coverage": str(coverage),
        "score": score,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("witnesses", type=Path, nargs="+")
    args = parser.parse_args()
    for witness_path in args.witnesses:
        print(json.dumps(replay(witness_path), ensure_ascii=False))
