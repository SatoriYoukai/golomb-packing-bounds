# SPDX-License-Identifier: Apache-2.0
"""Compare the independent checker to exhaustive enumeration on small grids."""
import argparse
from itertools import combinations, combinations_with_replacement
import random
from pathlib import Path

from check_prices import verify


def brute(t, prices):
    def price(tail):
        return sum(prices[b-a] for a, b in combinations((0,) + tail, 2))
    return min(price(tail) for tail in combinations_with_replacement(range(len(prices)), t-1))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("executable", type=Path)
    args = parser.parse_args()
    rng = random.Random(251231)
    count = 0
    for t in range(2, 8):
        for n in (1, 3, 6, 9):
            limit = (2**63-1) // (128*(n+1))
            grids = [[0]*(n+1), [limit]*(n+1), list(range(n+1)), list(reversed(range(n+1))),
                     [rng.choice([0, limit]) for _ in range(n+1)],
                     [rng.randrange(limit+1) for _ in range(n+1)]]
            for prices in grids:
                result = verify(args.executable, dict(marks=t, grid=n, prices=prices))
                expected = brute(t, prices)
                if result["minimum"] != expected:
                    raise RuntimeError((t, n, prices, result, expected))
                if (expected > 0) != ("coverage" in result):
                    raise RuntimeError("a density bound requires a positive minimum")
                count += 1
    print(f"{count} exhaustive comparisons passed")


if __name__ == "__main__":
    main()
