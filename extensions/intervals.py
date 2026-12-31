# SPDX-License-Identifier: Apache-2.0
"""Recompute the expanded mixtures and prices, then compare the exact fractions."""

import argparse
import json
import sys
from fractions import Fraction
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path[:0] = [str(ROOT), str(HERE), str(ROOT / "benchmarks")]

import check
from check_extended import audit
from compare import compare


def verify_entry(key, record, args):
    path = HERE / key
    if record["kind"] == "lower":
        actual = audit(path)
    else:
        actual = check.check(path, args.binary)
    for name, value in record.items():
        if name != "kind" and actual.get(name) != value:
            raise ValueError(f"{path}: mismatch for {name}")
    print(f"verified {key}: {actual['coverage']}", flush=True)
    return Fraction(actual["coverage"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--lower-only", action="store_true", help="skip the C++ price search"
    )
    parser.add_argument("--binary", type=Path, default=check.DEFAULT_EXE)
    args = parser.parse_args()
    records = json.loads((HERE / "manifest.json").read_bytes())
    intervals = {}
    for t in (6, 7):
        for kind, choose in (("lower", max), ("upper", min)):
            if kind == "upper" and args.lower_only:
                continue
            values = [
                verify_entry(key, row, args)
                for key, row in records.items()
                if row["marks"] == t and row["kind"] == kind
            ]
            intervals[f"certificates/t{t}/{kind}.json"] = {
                "coverage": str(choose(values))
            }
    if not args.lower_only:
        print(json.dumps([compare(intervals, t) for t in (6, 7)], indent=2))


if __name__ == "__main__":
    main()
