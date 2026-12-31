# SPDX-License-Identifier: Apache-2.0
"""Check an integer price grid with the independent C++ search."""
import argparse
from fractions import Fraction
from hashlib import sha256
from itertools import combinations
import json
import math
from pathlib import Path
import subprocess


def unique_keys(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("duplicate JSON key")
    return result


def verify(executable, data):
    if type(data) is not dict or set(data) != {"marks", "grid", "prices"}:
        raise ValueError("expected marks, grid and prices")
    t, n, prices = data["marks"], data["grid"], data["prices"]
    if type(t) is not int or type(n) is not int or not (2 <= t <= 7 and 1 <= n <= 4096):
        raise ValueError("unsupported dimensions")
    maximum = (2**63 - 1) // (128 * (n + 1))
    if (type(prices) is not list or len(prices) != n + 1
            or any(type(v) is not int or not 0 <= v <= maximum for v in prices)):
        raise ValueError("invalid prices")
    raw = f"{t} {n}\n" + " ".join(map(str, prices)) + "\n"
    proc = subprocess.run([str(executable.resolve())], input=raw, text=True,
                          stdout=subprocess.PIPE, check=True)
    rows = [line.split() for line in proc.stdout.splitlines()]
    if (len(rows) != 3 or [len(row) for row in rows] != [2, t + 1, 2]
            or [row[0] for row in rows] != ["minimum", "witness", "boxes"]):
        raise RuntimeError("unexpected native checker output")
    value = int(rows[0][1])
    witness = list(map(int, rows[1][1:]))
    boxes = int(rows[2][1])
    if witness[0] != 0 or witness[-1] > n or sorted(witness) != witness:
        raise RuntimeError("invalid witness")
    if sum(prices[b-a] for a, b in combinations(witness, 2)) != value:
        raise RuntimeError("witness has wrong price")
    patterns = math.comb(n+t-1, t-1)
    if boxes <= 0 or boxes > 2*patterns-1 or boxes % 2 == 0:
        raise RuntimeError("invalid binary-tree count")
    result = dict(marks=t, grid=n, minimum=value, witness=witness, boxes=boxes)
    if value > 0:
        upper = Fraction(math.comb(t, 2) * (2*sum(prices) - prices[0] - prices[-1]),
                         2*n*value)
        result.update(coverage=str(upper), ceil_ppb=math.ceil(10**9*upper))
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("executable", type=Path)
    p.add_argument("certificates", type=Path, nargs="+")
    args = p.parse_args()
    for path in args.certificates:
        if path.stat().st_size > 1024**2:
            raise ValueError("price file exceeds one MiB")
        raw = path.read_bytes()
        result = verify(args.executable, json.loads(raw, object_pairs_hook=unique_keys))
        result.update(file=path.name, sha256=sha256(raw).hexdigest())
        print(json.dumps(result), flush=True)


if __name__ == "__main__":
    main()
