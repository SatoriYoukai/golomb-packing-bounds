# SPDX-License-Identifier: Apache-2.0
"""Replay the dual searches from the two pinned BeatArXiv price vectors."""

import argparse
import hashlib
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
# Width, box radius, iteration limit, LP method, number of initial blocks.
ROUTES = {
    6: [
        (720, 20, 65, "simplex", 0),
        (1152, 30, 60, "simplex", 0),
        (1456, 9, 60, "simplex", 0),
        (2048, 3, 48, "ipm", 0),
        (2560, 2, 30, "ipm", 0),
    ],
    7: [
        (432, 100, 65, "simplex", 0),
        (768, 50, 60, "simplex", 0),
        (1280, 17, 60, "simplex", 0),
        (1536, 6, 48, "ipm", 0),
        (2560, 3, 12, "ipm", 0),
    ],
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("marks", type=int, choices=sorted(ROUTES))
    parser.add_argument("--work", type=Path, required=True)
    parser.add_argument("--through", type=int, help="stop after this grid")
    parser.add_argument(
        "--after", type=int, help="read this grid from the work directory and continue"
    )
    args = parser.parse_args()
    t = args.marks
    route = ROUTES[t]
    grids = [step[0] for step in route]
    through = grids[-1] if args.through is None else args.through
    if through not in grids or args.after is not None and args.after not in grids:
        parser.error(f"available grids for t={t} are {grids}")
    if args.after is not None and through <= args.after:
        parser.error("--through must be larger than --after")
    args.work.mkdir(exist_ok=True, parents=True)

    def path(n):
        return args.work / f"t{t}-{n}.json"

    src = None if args.after is None else path(args.after)
    if src is not None and not src.is_file():
        parser.error(f"missing source {src}")

    for n, radius, cycles, method, pool in route:
        if args.after is not None and n <= args.after:
            continue
        dest = path(n)
        command = [
            sys.executable,
            "-B",
            str(HERE / "generate.py"),
            str(t),
            str(n),
            str(dest),
            "--trust",
            str(radius),
            "--cycles",
            str(cycles),
            "--dual",
            method,
        ]
        if src is not None:
            command.extend(["--src", str(src)])
        if pool:
            command.extend(["--pool", str(pool), "--cap", "1800000"])
        print("running", *command, flush=True)
        subprocess.run(command, check=True)
        print("sha256", hashlib.sha256(dest.read_bytes()).hexdigest(), dest, flush=True)
        src = dest
        if n == through:
            break


if __name__ == "__main__":
    main()
