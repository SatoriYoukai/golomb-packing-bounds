# SPDX-License-Identifier: Apache-2.0
"""Turn a raw knot-feasible integer mixture into a lower certificate.

The input uses the lower JSON schema except that full-span rows with
repeated outer marks are permitted. See notes/repair.md for the proof.
"""

import argparse
import json
from collections import Counter
from fractions import Fraction
from itertools import combinations
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import check


def cell_peak(left, right, increment):
    """Maximum of (1-x)*left + x*right + increment*x*(1-x)."""
    slope = right - left + increment
    if 0 < slope < 2 * increment:
        return left + Fraction(slope * slope, 4 * increment)
    return Fraction(max(left, right))


def incident(row, n):
    return {
        k for x, y in combinations(row, 2) for k in (y - x - 1, y - x) if 0 <= k < n
    }


def variation(values, n):
    intervals = {k for j in values for k in (j - 1, j) if 0 <= k < n}
    return sum(abs(values[k + 1] - values[k]) for k in intervals)


def repair(data, limit=10**20):
    """Return a new certificate and exact diagnostics for both loss bounds."""
    check.bounded(limit, 1, 10**40, "weight limit")
    check.require(
        type(data) is dict and set(data) == {"marks", "span", "patterns"},
        "expected marks, span, patterns",
    )
    t = check.bounded(data["marks"], 6, 7, "number of marks")
    n = check.bounded(data["span"], 1, 10**6, "span")
    rows = data["patterns"]
    check.require(type(rows) is list and 0 < len(rows) <= 8192, "bad number of rows")
    weights = Counter()
    for item in rows:
        check.require(
            type(item) is dict and set(item) == {"pattern", "weight"}, "bad row"
        )
        b = item["pattern"]
        check.require(type(b) is list and len(b) == t, "bad row length")
        for j in b:
            check.bounded(j, 0, n, "mark")
        check.require(b[0] == 0 and b == sorted(b), "bad row order or origin")
        weights[tuple(b)] += check.bounded(item["weight"], 1, 10**40, "weight")
    raw = Counter()
    formal = Counter()
    height = Counter()
    links = Counter()
    valid = {}
    for b, w in weights.items():
        full = b[-1] == n
        ok = not full or (b[1] > 0 and b[-2] < n)
        if ok:
            valid[b] = w
        for x, y in combinations(b, 2):
            d = y - x
            load = w * (2 if d in (0, n) else 1)
            raw[d] += load
            if ok:
                height[d] += load
        if full:
            for x in b[1:-1]:
                for d in (x, n - x):
                    formal[d] += w
                    if ok:
                        links[d] += w
    check.require(valid, "all rows have repeated full-span endpoints")
    scale = max(raw.values())
    # Normalize by the largest raw knot. Then divide a row by the largest
    # scale factor at its incident cells. Work in the original units here.
    cells = {k for j in height for k in (j - 1, j) if 0 <= k < n}
    peaks = {
        k: cell_peak(height[k], height[k + 1], links[k + 1] - links[k]) for k in cells
    }
    result = []
    for b, w in valid.items():
        divisor = max(Fraction(scale), max(peaks[k] for k in incident(b, n)))
        integer = int(limit * w / divisor)
        if integer:
            result.append({"pattern": list(b), "weight": integer})

    check.require(result, "all weights round to zero, increase --limit")
    cert = {"marks": t, "span": n, "patterns": result}
    checked = check.lower(cert)
    check.require(Fraction(checked["peak"]) <= limit, "unexpected load after repair")
    valid_mass = Fraction(sum(valid.values()), scale)
    raw_mass = Fraction(sum(weights.values()), scale)
    rounded_mass = Fraction(checked["total_weight"], limit)
    budget = min(variation(links, n), variation(formal, n))
    variation_term = Fraction(budget, 4 * scale)
    loss_bound = variation_term + Fraction(len(valid), limit)
    check.require(valid_mass - rounded_mass <= loss_bound, "unexpected mass loss")
    diagnostics = {
        "raw_knot_peak": scale,
        "normalized_mass": str(raw_mass),
        "discarded_mass": str(raw_mass - valid_mass),
        "local_loss_bound": str(variation_term),
        "local_loss_bound_with_rounding": str(loss_bound),
        "rounded_mass": str(rounded_mass),
        "result": checked,
    }
    return cert, diagnostics


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("source", type=Path)
    p.add_argument("output", type=Path)
    p.add_argument("--limit", type=int, default=10**20)
    args = p.parse_args()
    check.require(args.source.stat().st_size <= 1024**2, "source exceeds one MiB")
    cert, info = repair(check.decode(args.source.read_bytes()), args.limit)
    raw = (json.dumps(cert, separators=(",", ":")) + "\n").encode("utf-8")
    check.require(len(raw) <= 1024**2, "output exceeds one MiB, try smaller --limit")
    with args.output.open("xb") as f:
        f.write(raw)
    print(json.dumps(info, indent=2))


if __name__ == "__main__":
    main()
