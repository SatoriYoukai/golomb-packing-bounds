"""Double the mesh and optimize an initially broad support with full interval cones."""

import argparse
from lift import lift
from stratified import stratified
from search import load, cone, save, np, tell


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("source")
    ap.add_argument("name")
    ap.add_argument("--top", type=int, default=1800)
    ap.add_argument("--iters", type=int, default=12)
    ap.add_argument("--retain", type=int, default=4200)
    ap.add_argument("--batch", type=int, default=1000)
    args = ap.parse_args()
    n, pts, w = load(args.source)
    pts = lift(n, pts[np.argsort(-w)[: args.top]])
    n *= 2
    rng = np.random.default_rng(412)
    for i in range(args.iters):
        tell("direct lift iteration", i)
        w, p, l = cone(n, pts)
        if len(pts) <= 8192:
            save(args.name + ".json", n, pts, w)
        keep = np.argsort(-w)[: args.retain]
        if i == 0 and len(pts) > 8192:
            pts = pts[keep]
            continue
        cols = stratified(n, pts, w, p, l, rng, args.batch)
        pts = np.unique(np.vstack([pts[keep], cols]), axis=0)


if __name__ == "__main__":
    main()
