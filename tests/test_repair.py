# SPDX-License-Identifier: Apache-2.0
"""A row unrelated to an overloaded interval need not lose mass."""

from fractions import Fraction
from pathlib import Path
import random
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import check
from search.repair import repair


class RepairTests(unittest.TestCase):
    def test_strict_gain(self):
        data = {
            "marks": 6,
            "span": 4,
            "patterns": [
                {"pattern": [0, 1, 2, 2, 2, 4], "weight": 100},
                {"pattern": [0, 0, 0, 0, 0, 0], "weight": 1},
            ],
        }
        before = check.lower(data)
        self.assertEqual(
            (before["max_knot"], before["peak"], before["peak_at"]),
            (630, "645", "17/10"),
        )
        cert, diag = repair(data, 27090)
        self.assertEqual([r["weight"] for r in cert["patterns"]], [4200, 43])
        self.assertEqual(diag["result"]["coverage"], "4243/7224")
        self.assertGreater(
            Fraction(diag["result"]["coverage"]), Fraction(before["coverage"])
        )

    def test_mixed(self):
        rng = random.Random(854)
        for t in (6, 7):
            for n in range(1, 17):
                rows = [{"pattern": [0] * t, "weight": 3}]
                for i in range(30):
                    b = [0] + sorted(rng.randint(0, n) for _ in range(t - 1))
                    rows.append({"pattern": b, "weight": rng.randint(1, 9999)})
                data = {"marks": t, "span": n, "patterns": rows}
                cert, diag = repair(data)
                self.assertLessEqual(Fraction(check.lower(cert)["peak"]), 10**20)
                if n == 1:
                    self.assertEqual(len(cert["patterns"]), 1)
                    self.assertGreater(Fraction(diag["discarded_mass"]), 0)

    def test_no_valid_row(self):
        invalid = {"pattern": [0, 0, 1, 2, 2, 3], "weight": 1}
        with self.assertRaises(ValueError):
            repair({"marks": 6, "span": 3, "patterns": [invalid]})


if __name__ == "__main__":
    unittest.main()
