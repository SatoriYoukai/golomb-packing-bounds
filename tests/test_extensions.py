# SPDX-License-Identifier: Apache-2.0
"""Check that research mixtures are separate and that binary reconstruction agrees."""

import json
import sys
import unittest
from fractions import Fraction
from itertools import combinations_with_replacement
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT), str(ROOT / "extensions")]

import check
from check_extended import check_input
from offset_replay import replay


class ExtensionTests(unittest.TestCase):
    def test_benchmark_caps_are_unchanged(self):
        expanded = json.loads((ROOT / "extensions" / "manifest.json").read_bytes())
        for name, record in expanded.items():
            if record["kind"] == "lower":
                self.assertGreater(record["rows"], 8192)
                self.assertGreater(record["bytes"], 1024**2)
                with self.assertRaises(ValueError):
                    check.check(ROOT / "extensions" / name)

    def test_binary_reconstruction(self):
        for t in (6, 7):
            for n in range(1, 5):
                mixture = {"marks": t, "span": n, "patterns": []}
                for tail in combinations_with_replacement(range(n + 1), t - 1):
                    b = [0, *tail]
                    if b[-1] == n and (b[1] == 0 or b[-2] == n):
                        continue
                    row = {"pattern": b, "weight": 1 + len(mixture["patterns"])}
                    mixture["patterns"].append(row)
                    self.assert_match(dict(mixture, patterns=[row]))
                self.assert_match(mixture)

    def assert_match(self, data):
        check_input(data)
        peak, value = replay(data)
        reference = check.lower(data)
        self.assertEqual(peak, Fraction(reference["peak"]))
        self.assertEqual(value, Fraction(reference["coverage"]))

    def test_invalid_mixtures(self):
        for row in [
            {"pattern": [0, 0, 1, 1, 1, 2], "weight": 1},
            {"pattern": [0, 1, 1, 1, 2, 2], "weight": 1},
            {"pattern": [0, 1, 1, 1, 1, 2], "weight": True},
            {"pattern": [0, 1, 1, 1, 1, 2], "weight": 10**40 + 1},
        ]:
            with self.assertRaises(ValueError):
                check_input({"marks": 6, "span": 2, "patterns": [row]})


if __name__ == "__main__":
    unittest.main()
