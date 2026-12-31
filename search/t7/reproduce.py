"""Replay the search from the pinned public seven-mark mixture."""
from __future__ import annotations

import argparse
from dataclasses import dataclass
import hashlib
from pathlib import Path
import urllib.request

from audit import audit, read
from optimizer import load, master, np, save
from patterns import canonical, price, refine

REVISION = "c1cbeef96cafa7d02f9193cd6c6af884e6ba817e"
URL = (
    f"https://raw.githubusercontent.com/beatarxiv/beatarxiv/{REVISION}/"
    "papers/golomb-ruler-packing-density-t7/submissions/2018cx_grid_768.json"
)
SHA256 = "028cec8836e39e86a20a7ea91b00afdf57ff65c82a516cb6fa6bcdb1ab9b96d1"


@dataclass(frozen=True)
class Stage:
    name: str
    steps: int
    seed: int
    retained: int
    batch: int
    base: int = 1
    parents: int = 0
    compress: bool = False


# The final entry dispatches to fixed.py, which has its own sequence of solves.
# Earlier entries count restricted master solves, including the first.
STAGES = [
    Stage("reweight", 1, 0, 0, 0),
    Stage("nearby", 12, 731, 1800, 420),
    Stage("balanced", 15, 731, 1500, 900),
    Stage("span1536", 5, 882, 3100, 1300, 2, 1510, False),
    Stage("span3072", 2, 1221, 5500, 2300, 2, 2850, False),
    Stage("span8128", 0, 0, 0, 0),
]


def source(path, work):
    if path is None:
        path = work / "2018cx_grid_768.json"
        if not path.exists():
            with urllib.request.urlopen(URL, timeout=60) as req:
                data = req.read((1 << 20) + 1)
            if hashlib.sha256(data).hexdigest() != SHA256:
                raise ValueError("source download failed the SHA-256 check")
            path.write_bytes(data)
    if hashlib.sha256(path.read_bytes().replace(b"\r\n", b"\n")).hexdigest() != SHA256:
        raise ValueError("expected the pinned Xiao Cui witness")
    if audit(path)["metric_value"] != 936758657:
        raise ValueError("source score mismatch")
    return path


def run(stage, previous, output):
    if stage.name == "span8128":
        from fixed import run as fixed_run
        return fixed_run(previous, output)
    n, points, w = load(previous)
    rng = np.random.default_rng(stage.seed)
    if stage.base > 1:
        integer_weights = [row["weight"] for row in read(previous)["patterns"]]
        points = refine(n, points, w, stage.base, stage.seed, stage.parents, integer_weights)
        n *= stage.base
    elif stage.name != "reweight":
        points = np.unique(canonical(n, points), axis=0)
    for step in range(stage.steps):
        print(stage.name, step + 1, "of", stage.steps, "columns", len(points), flush=True)
        w, p, link = master(n, points)
        if len(points) <= 8192:
            score = save(output, n, points, w)
            print("certified ppb", int(score * 10**9), flush=True)
        elif stage.compress:
            idx = np.argsort(-w)[:8192]
            score = save(output, n, points[idx], w[idx])
            print("truncated ppb", int(score * 10**9), flush=True)
        if step + 1 == stage.steps:
            break
        if stage.compress and step == 0:
            points = points[np.sort(np.argsort(-w)[:8192])]
            continue
        if stage.base > 1:
            idx = np.argsort(-w)[: stage.retained]
            points, w = points[idx], w[idx]
        add = price(n, points, w, p, link, rng, stage.batch, stage.name != "nearby")
        if len(add) == 0:
            break
        if stage.base == 1 and len(points) > stage.retained:
            points = points[np.argsort(-w)[: stage.retained]]
        points = np.unique(np.vstack([points, add]), axis=0)
    result = audit(output)
    print(stage.name, result, flush=True)


def main():
    names = [s.name for s in STAGES]
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--work", type=Path, required=True, help="Directory for stage outputs")
    ap.add_argument("--input", type=Path, help="Optional local copy of the pinned source")
    ap.add_argument("--through", choices=names, default=names[-1])
    ap.add_argument("--after", choices=names, help="Resume after an existing stage in --work")
    args = ap.parse_args()
    first = 0 if args.after is None else names.index(args.after) + 1
    last = names.index(args.through)
    if first > last:
        ap.error("empty stage range")
    args.work.mkdir(parents=True, exist_ok=True)
    if first:
        previous = args.work / (names[first - 1] + ".json")
        print("resuming with", audit(previous), flush=True)
    else:
        previous = source(args.input, args.work)
    for stage in STAGES[first : last + 1]:
        output = args.work / (stage.name + ".json")
        if output.exists():
            raise FileExistsError(f"choose a new --work directory or resume after {stage.name}")
        run(stage, previous, output)
        previous = output


if __name__ == "__main__":
    main()
