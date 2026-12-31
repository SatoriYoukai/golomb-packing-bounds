# SPDX-License-Identifier: Apache-2.0
"""Check the digit lift by comparing complete piecewise quadratic profiles."""

import unittest
from collections import Counter
from fractions import Fraction
from itertools import combinations, combinations_with_replacement, product


def draws(t, q, full):
    if q != 2 or t not in (6, 7):
        yield from product(range(q), repeat=t)
        return
    # Bit masks encode linear forms over the binary field. In a full row,
    # the outside forms have masks 1 and 2. No interior mask is in their span.
    if t == 6:
        masks = [1, 4, 5, 6, 7, 2]
    elif full:
        masks = [1, 4, 5, 6, 7, 8, 2]
    else:
        masks = list(range(1, 8))
    for r in range(1 << max(masks).bit_length()):
        yield tuple((r & m).bit_count() % 2 for m in masks)


def refine(n, b, q):
    counts = Counter()
    for digits in draws(len(b), q, b[-1] == n):
        if b[-1] == n and digits[0] < digits[-1]:
            digits = (digits[-1], *digits[1:-1], digits[0])
        row = sorted(q * x + y for x, y in zip(b, digits))
        child = tuple(x - row[0] for x in row)
        counts[child] += 1
    return counts


def profile(n, weights, subdivisions):
    height = [0] * (n + 1)
    links = [0] * (n + 1)
    for b, weight in weights.items():
        for x, y in combinations(b, 2):
            height[y - x] += weight
        if b[-1] == n:
            for x in b[1:-1]:
                links[x] += weight
                links[n - x] += weight
    height[0] *= 2
    height[-1] *= 2
    result = []
    for k in range(n):
        for j in range(subdivisions):
            x = Fraction(j, subdivisions)
            result.append(
                (1 - x) * height[k]
                + x * height[k + 1]
                + x * (1 - x) * (links[k + 1] - links[k])
            )
    return result + [Fraction(height[-1])]


class LiftTests(unittest.TestCase):
    def test_profiles(self):
        count = 0
        for t, qs in [(3, [1, 2, 3, 4, 6]), (4, [2, 3, 6]), (6, [2]), (7, [2])]:
            for n in range(1, 5):
                for tail in combinations_with_replacement(range(n + 1), t - 1):
                    b = (0,) + tail
                    if b[-1] == n and (not b[1] or b[-2] == n):
                        continue
                    for q in qs:
                        children = refine(n, b, q)
                        for c in children:
                            self.assertTrue(
                                c[-1] < q * n
                                or c[-1] == q * n
                                and 0 < c[1] <= c[-2] < q * n
                            )
                        weight = Fraction(q, sum(children.values()))
                        # Endpoints and midpoint suffice on each fine interval.
                        self.assertEqual(
                            profile(n, {b: 1}, 2 * q),
                            [weight * v for v in profile(q * n, children, 2)],
                        )
                        count += 1
        self.assertEqual(count, 518)


if __name__ == "__main__":
    unittest.main()
