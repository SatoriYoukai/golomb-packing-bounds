# SPDX-License-Identifier: Apache-2.0
"""Boundary cases and small independent enumerations of the verifier."""

import hashlib
import json
import random
import subprocess
import sys
import unittest
from fractions import Fraction
from itertools import combinations, combinations_with_replacement
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import check


def row(b, n, weight=1):
    return {"marks": len(b), "span": n, "patterns": [{"pattern": b, "weight": weight}]}


class LowerTests(unittest.TestCase):
    def test_peak_inside_interval(self):
        # A check at integer knots alone would incorrectly certify more.
        for b, n, peak, where, knot, ratio in [
            ([0, 1, 1, 1, 1, 2], 2, "25/2", "1/4", 12, "3/5"),
            ([0, 1, 1, 2, 2, 2, 3], 3, "56/5", "4/5", 11, "5/8"),
        ]:
            got = check.lower(row(b, n))
            self.assertEqual(
                (got["peak"], got["peak_at"], got["max_knot"], got["coverage"]),
                (peak, where, knot, ratio),
            )
            self.assertGreater(Fraction(peak), knot)
            self.assertEqual(check.lower(row(b, n, 10**40))["coverage"], ratio)

    def test_left_endpoint_and_partial_span(self):
        got = check.lower(row([0] * 6, 1))
        self.assertEqual(
            (got["peak"], got["peak_at"], got["coverage"]), ("30", "0", "1/2")
        )
        # Repeated endpoints of the row are allowed if its span is shorter.
        check.lower(row([0, 0, 1, 2, 2, 2], 3))

    def test_right_endpoint(self):
        # The pair at span 40 has doubled height. The other distances are
        # distinct, so no other knot exceeds one and no interval exceeds two.
        got = check.lower(row([0, 1, 4, 10, 18, 40], 40))
        self.assertEqual((got["peak"], got["peak_at"]), ("2", "40"))

    def test_reject(self):
        for data in [
            row([0, 0, 1, 1, 1, 2], 2),
            row([0, 1, 1, 1, 2, 2], 2),
            row([1] * 6, 2),
            row([0, 1, 0, 0, 0, 1], 2),
            row([0, 0, 0, 0, 0, 3], 2),
            row([0, False, 0, 0, 0, 0], 1),
            row([0] * 6, 1, 0),
            row([0] * 6, 1, True),
            row([0] * 6, 1, 10**40 + 1),
            row([0] * 5, 1),
            dict(row([0] * 6, 1), patterns=[]),
            dict(row([0] * 6, 1), patterns=row([0] * 6, 1)["patterns"] * 8193),
            dict(row([0] * 6, 1), extra=0),
        ]:
            with self.assertRaises(ValueError):
                check.lower(data)
        for raw in [b'{"a":1,"a":2}', b'{"a":1.0}', b'{"a":1e10}', b"NaN"]:
            with self.assertRaises(ValueError):
                check.decode(raw)


def brute(t, w):
    return min(
        sum(w[y - x] for x, y in combinations((0,) + tail, 2))
        for tail in combinations_with_replacement(range(len(w)), t - 1)
    )


def run_native(t, n, w, reverse):
    cmd = [str(check.DEFAULT_EXE)]
    if not reverse:
        cmd.append("--no-reversal")
    raw = " ".join(map(str, [t, n, *w])) + "\n"
    return subprocess.run(cmd, input=raw, capture_output=True, text=True)


class UpperTests(unittest.TestCase):
    def test_exhaustive(self):
        rng = random.Random(24680)
        for t in (6, 7):
            for n in (1, 2, 3, 4, 5, 8):
                limit = (2**63 - 1) // (128 * (n + 1))
                for w in [
                    [0] * (n + 1),
                    [limit] * (n + 1),
                    [rng.randint(0, 40) for _ in range(n + 1)],
                    [rng.randint(0, limit) for _ in range(n + 1)],
                ]:
                    expected = brute(t, w)
                    for reverse in (False, True):
                        with self.subTest(t=t, n=n, w=w, reverse=reverse):
                            result = run_native(t, n, w, reverse)
                            self.assertEqual(result.returncode, 0, result.stderr)
                            v, arg, _ = result.stdout.splitlines()
                            x = list(map(int, arg.split()))
                            self.assertEqual(int(v), expected)
                            self.assertEqual(len(x), t)
                            self.assertEqual(x[0], 0)
                            self.assertEqual(sorted(x), x)
                            self.assertLessEqual(x[-1], n)
                            self.assertEqual(
                                sum(w[b - a] for a, b in combinations(x, 2)), expected
                            )

    def test_native_reject(self):
        for t, n, w in [
            (6, 2, [1, 2]),
            (6, 2, [1, 2, 3, 4]),
            (7, 2, [-1, 2, 3]),
            (6, 2, [(2**63 - 1) // 384 + 1, 2, 3]),
            (5, 2, [1, 2, 3]),
            (7, 4097, [0] * 4098),
        ]:
            self.assertNotEqual(run_native(t, n, w, True).returncode, 0)
        with self.assertRaises(ValueError):
            check.upper({"marks": 6, "grid": 2, "prices": [0, 0, 0]})
        # Constant prices make the box bound sharp at the root even at
        # the largest grid and at the exact arithmetic guard.
        got = check.upper(
            {"marks": 7, "grid": 4096, "prices": [(2**63 - 1) // (128 * 4097)] * 4097}
        )
        self.assertEqual(got["coverage"], "1")
        self.assertEqual(got["boxes"], 1)
        self.assertEqual(got["all_patterns"], 6592537698782475265)

    def test_pinned_prices(self):
        for t, digest, upper in [
            (
                6,
                "368732f05340c6b9cb11073a2372da12334a5e60977230e8e4651c229800ce05",
                "625645900737215/639999999999936",
            ),
            (
                7,
                "e7f2a64c4d61834fbe9794a8a5c463e72f8a40b7145281161208d73513877883",
                "84311472391769/90000000000009",
            ),
        ]:
            raw = (ROOT / "search" / "upper" / f"prices{t}.json").read_bytes()
            self.assertEqual(hashlib.sha256(raw).hexdigest(), digest)
            data = json.loads(raw)
            got = check.upper({k: data[k] for k in ("marks", "grid", "prices")})
            self.assertEqual(got["minimum"], int(data["minimum"]))
            self.assertEqual(got["coverage"], upper)


if __name__ == "__main__":
    unittest.main()
