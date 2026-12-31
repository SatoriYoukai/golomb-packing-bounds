# SPDX-License-Identifier: Apache-2.0
"""Reconstruct each quadratic from its two knots and midpoint using binary offsets.

Enumerating independent bits bypasses analytic formulas for the individual
pair kernels.  Only the known polynomial degree (at most two) is used.
"""

import argparse
import sys
from collections import Counter
from fractions import Fraction
from functools import cache
from itertools import combinations, product
from math import comb
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from check_extended import read


@cache
def distance_counts(gap, link_left, link_right):
    counts = Counter()
    for u, v, left, right in product((0, 1), repeat=4):
        if link_left:
            left = max(u, v)
        if link_right:
            right = min(u, v)
        counts[abs(2 * gap + right - left)] += 1
    return tuple(counts.items())


def replay(data):
    n, t = data["span"], data["marks"]
    halfgrid = Counter()
    for row in data["patterns"]:
        marks = row["pattern"]
        full = marks[-1] == n
        for i, j in combinations(range(t), 2):
            for distance, count in distance_counts(
                marks[j] - marks[i], full and i == 0, full and j == t - 1
            ):
                halfgrid[distance] += row["weight"] * count
    # 2P times 8 equals the count in sixteen equally likely draws.
    # For the continuous one-sided boundary value double the exact point load.
    halfgrid[0] *= 2
    halfgrid[2 * n] *= 2
    peak = max(halfgrid.values())
    for k in range(n):
        l, mid, r = (halfgrid[2 * k + j] for j in range(3))
        c = 2 * (l + r - 2 * mid)
        b = r - l - c
        if c < 0 and 0 < b < -2 * c:
            peak = max(peak, l - Fraction(b * b, 4 * c))
    peak = Fraction(peak, 8)
    total = sum(row["weight"] for row in data["patterns"])
    return peak, comb(t, 2) * total / (n * peak)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("witness", type=Path, nargs="+")
    for path in parser.parse_args().witness:
        _, data = read(path)
        peak, coverage = replay(data)
        print(path.name, peak, coverage, coverage * 10**9 // 1)
