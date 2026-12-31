# SPDX-License-Identifier: Apache-2.0
"""Reproduce the two dyadic stages leading to the large span-12288 certificate."""

import argparse
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "search" / "t7"))
sys.path.insert(0, str(HERE.parent))
from audit import read
from check_extended import audit
from optimizer import load, master, np, save
from patterns import refine


def parent(source, span):
    n, rows, weights = load(source)
    if n != span:
        raise ValueError(f"expected span {span}")
    integers = [r["weight"] for r in read(source)["patterns"]]
    return n, rows, weights, integers


def span6144(source, output):
    """Produce the distinct 6144-grid parent of the 12288-grid research witness."""
    if output.exists():
        raise FileExistsError(output)
    n, rows, w, integers = parent(source, 3072)
    points = refine(n, rows, w, 2, 1771, 4950, integers)
    weights, _, _ = master(6144, points)
    keep = np.argsort(-weights)[:8192]
    save(output, 6144, points[keep], weights[keep])
    reduced = points[np.sort(keep)]
    weights, _, _ = master(6144, reduced)
    save(output, 6144, reduced, weights)


def span12288(source, output):
    if output.exists():
        raise FileExistsError(output)
    n, rows, w, integers = parent(source, 6144)
    points = refine(n, rows, w, 2, 8072, 8100, integers)
    target = 12288
    print("span", target, "columns", len(points), flush=True)
    weights, _, _ = master(target, points)
    patterns = []
    for p, mass in zip(points, weights, strict=True):
        w = round(float(mass) * 10**16)
        if w > 0:
            patterns.append({"pattern": p.tolist(), "weight": w})
    result = {"marks": 7, "span": target, "patterns": patterns}
    data = json.dumps(result, separators=(",", ":")) + "\n"
    with output.open("xb") as fp:
        fp.write(data.encode("ascii"))
    print(audit(output), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", type=int, choices=(6144, 12288))
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    {6144: span6144, 12288: span12288}[args.stage](args.source, args.output)
