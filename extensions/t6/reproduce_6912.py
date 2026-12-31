# SPDX-License-Identifier: Apache-2.0
"""Rebuild or check the unrestricted 6912-grid six-mark certificate."""

import argparse
import hashlib
import itertools
import json
import os
import sys
from pathlib import Path


def ternary(source, target):
    from search import cone, load, np, save
    from refine import canonical
    from stratified import stratified

    if target.exists():
        raise FileExistsError(f"ternary checkpoint already exists: {target}")
    n, points, weights = load(source)
    if n != 1152:
        raise ValueError("expected the span-1152 gain witness")
    parents = points[np.argsort(-weights)[:1500]]
    full = parents[:, -1] == n
    children = []
    for a, b, c in itertools.product(range(3), repeat=3):
        offsets = [a, c, (a + c) % 3, (b + c) % 3, (a + b + c) % 3, b]
        child = 3 * parents + offsets
        child[full, 0] = max(a, b)
        child[full, -1] = 3 * n + min(a, b)
        children.append(canonical(3 * n, child))
    points = np.unique(np.vstack(children), axis=0)
    rng = np.random.default_rng(420)
    for stage in range(4):
        weights, prices, links = cone(3 * n, points)
        if len(points) <= 8192:
            save(str(target), 3 * n, points, weights)
        if stage == 3:
            break
        keep = points[np.argsort(-weights)[:5700]]
        if stage == 0:
            points = keep
        else:
            extra = stratified(3 * n, points, weights, prices, links, rng, 1100)
            points = np.unique(np.vstack([keep, extra]), axis=0)


def solve(source, target):
    from search import cone, load, np
    from lift import lift

    n, points, weights = load(source)
    if n != 3456:
        raise ValueError("expected the span-3456 ternary checkpoint")
    points = lift(n, points[np.argsort(-weights)[:4850]])
    weights, _, _ = cone(2 * n, points)
    with target.open("wb") as f:
        np.savez(f, pts=points, w=weights)


def freeze(source, target):
    import numpy as np

    with np.load(source) as archive:
        points, weights = archive["pts"], archive["w"]
    if points.shape != (len(weights), 6):
        raise ValueError("inconsistent point and weight arrays")
    rows = []
    for points_i, weight in zip(points, weights):
        rounded = round(float(weight) * 10**16)
        if rounded > 0:
            rows.append({"pattern": points_i.tolist(), "weight": rounded})
    data = {"marks": 6, "span": 6912, "patterns": rows}
    target.write_bytes((json.dumps(data, separators=(",", ":")) + "\n").encode())


def check(source):
    # Apply upstream row validation in chunks, then evaluate one combined mixture.
    paper = (
        Path(os.environ["BEATARXIV_ROOT"]) / "papers/golomb-ruler-packing-density-t6"
    )
    sys.path.insert(0, str(paper.resolve()))
    import verify

    raw = source.read_bytes()
    data = json.loads(
        raw,
        object_pairs_hook=verify.unique_object,
        parse_int=verify.small_int,
        parse_float=verify.reject,
        parse_constant=verify.reject,
    )
    rows = data["patterns"]
    if data["span"] != 6912 or not isinstance(rows, list) or not rows:
        raise ValueError("expected a nonempty span-6912 mixture")
    validated = []
    for i in range(0, len(rows), verify.MAX_ROWS):
        part = {**data, "patterns": rows[i : i + verify.MAX_ROWS]}
        validated.extend(verify.Mixture.parse(part).patterns)
    ratio = verify.Mixture(data["span"], tuple(validated)).coverage()
    print("rows", len(rows), "coverage", ratio, "floor_ppb", 10**9 * ratio // 1)
    print("sha256", hashlib.sha256(raw).hexdigest())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    for name in ("ternary", "solve", "freeze", "check"):
        sub = commands.add_parser(name)
        sub.add_argument("source", type=Path)
        if name != "check":
            sub.add_argument("target", type=Path)
    args = parser.parse_args()
    if args.action == "check":
        check(args.source)
    else:
        {"ternary": ternary, "solve": solve, "freeze": freeze}[args.action](
            args.source, args.target
        )


if __name__ == "__main__":
    main()
