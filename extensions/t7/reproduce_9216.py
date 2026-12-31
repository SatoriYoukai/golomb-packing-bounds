# SPDX-License-Identifier: Apache-2.0
"""Triple the span-3072 support and solve the entire 9216-grid cone program."""

import argparse
import json
import sys
from itertools import product
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "search" / "t7"))
sys.path.insert(0, str(HERE.parent))
from audit import read
from check_extended import audit
from optimizer import load, master, np, peak
from patterns import _verify_refinement, canonical


def _ternary_offsets(full, rng):
    states = np.asarray(list(product(range(3), repeat=3)), np.int32)
    outside = np.array([(a, b, 1) for a in range(3) for b in range(3)], np.int32)
    forms = np.vstack(([1, 0, 0], rng.permutation(outside)[:5], [0, 1, 0]))
    offsets = (states @ forms.T + rng.integers(0, 3, size=(1, 7), dtype=np.int32)) % 3
    if full:
        offsets[:, [0, 6]] = np.sort(offsets[:, [0, 6]], axis=1)[:, ::-1]
    return offsets


def refine(n, points, weights, base, seed, target, integer_weights):
    """Preserve the entire load curve of the selected parents under rescaling."""
    offsets = _ternary_offsets
    if base != 3:
        raise ValueError("expected a ternary refinement")
    rng = np.random.default_rng(seed)
    weights = weights / peak(n, points, weights)
    idx = np.argsort(-weights)[:target]
    candidates, masses, integer_lift = [], [], []
    factor = 27
    for j in idx:
        b = points[j]
        digits = offsets(b[-1] == n, rng)
        lifted = canonical(base * n, b * base + digits)
        if len(lifted) != len(digits):
            raise ValueError("invalid refined row")
        candidates.extend(lifted)
        integer_lift.extend(
            [integer_weights[j] * base * (factor // len(lifted))] * len(lifted)
        )
        masses.extend([base * weights[j] / len(lifted)] * len(lifted))
    _verify_refinement(
        n,
        base,
        factor,
        points[idx],
        [integer_weights[j] for j in idx],
        candidates,
        integer_lift,
    )
    cols, ind = np.unique(candidates, axis=0, return_inverse=True)
    lifted_weights = np.bincount(ind.ravel(), weights=masses)
    before = peak(n, points[idx], weights[idx])
    after = peak(base * n, cols, lifted_weights)
    if abs(before - after) > 1e-9:
        raise ValueError("refined peak disagrees with original peak")
    return cols


def run(source, output):
    m, rows, weights = load(source)
    if m != 3072:
        raise ValueError("expected the span 3072 parent")
    integer_weights = [r["weight"] for r in read(source)["patterns"]]
    points = refine(m, rows, weights, 3, 3991, 3970, integer_weights)
    n = 3 * m

    print("span", n, "columns", len(points), flush=True)
    weights, _, _ = master(n, points)
    patterns = []
    for p, mass in zip(points, weights, strict=True):
        w = round(float(mass) * 10**16)
        if w > 0:
            patterns.append({"pattern": p.tolist(), "weight": w})
    result = {"marks": 7, "span": n, "patterns": patterns}
    data = json.dumps(result, separators=(",", ":")) + "\n"
    with output.open("xb") as fp:
        fp.write(data.encode("ascii"))
    print(audit(output), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    run(args.source, args.output)
