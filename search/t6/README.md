# Six-mark search

The input is Xiao Cui’s span-1152 six-mark witness, which builds on Alexander Richard Towell’s construction. The search prices additional patterns and maximizes their total weight subject to Cui’s second-order cone constraint on every unit interval. The grid is then subdivided with balanced offsets.

## Run the search

In Bash, start from the root of this project. Use an empty working directory for each experiment. The writer keeps the best previous file of each name.

```sh
git clone https://github.com/beatarxiv/beatarxiv upstream
git -C upstream checkout c1cbeef96cafa7d02f9193cd6c6af884e6ba817e
export BEATARXIV_ROOT="$(cd upstream && pwd)"
SCRIPTS="$(pwd)/search/t6"
mkdir run-t6 && cd run-t6
cp "$BEATARXIV_ROOT/papers/golomb-ruler-packing-density-t6/submissions/2018cx_conic_977566073.json" seed.json
python "$SCRIPTS/refine.py" --src seed.json --name trial --iters 2 --batch 420 --retain 2200
python "$SCRIPTS/refine.py" --src trial.json --name gain --iters 5 --batch 480 --retain 2300
python "$SCRIPTS/directlift.py" gain.json twice --top 1800 --iters 3
python "$SCRIPTS/directlift.py" twice.json quad --top 3300 --retain 6900 --batch 1100 --iters 12
python "$SCRIPTS/exchange.py" quad.json final --iters 3 --retain 6850 --batch 1260 --samples 360000
```

The first two stages used Windows Python 3.10.11, NumPy 2.2.6, SciPy 1.15.2 and Clarabel 0.11.1, with RNG seed 731. They reached 977566128 ppb. Grid subdivision used Linux (Google Colab), Python 3.13.18, NumPy 2.4.6, SciPy 1.16.3 and Clarabel 0.11.1, with RNG seed 412. The two grid stages reached 977568481 ppb on span 2304 and 977569404 ppb on span 4608. To regenerate the 977569390 checkpoint, use two iterations for the second directlift.py command. A single thread is used per solve. Numerical solver and platform differences may change the chosen columns, rounded weights and final score. Every saved witness is scored with exact arithmetic. A separate run of the released scripts in these two environments reproduced the span-4608 checkpoint byte for byte (SHA-256 c6513781b8dc87b9a30f62370ab1bdcd52c494f347229372025a2cf819be31b8).

## Subdivision and optimization

For each coarse pattern, enumerate the eight independent binary triples `a,b,c`. Add the six offset bits `a, c, a XOR c, b XOR c, a XOR b XOR c, b` to the doubled coordinates. For a full-span row assign the larger endpoint bit to the left endpoint and the smaller to the right. The pairwise-independent bits reproduce each ordinary pair’s offset marginals. Each interior bit is also independent of the two endpoint bits together, which preserves the endpoint-link distributions when the two outer offsets are sorted.

Fit the full interval cones, retain the highest-weight rows and refit. For each subsequent round, search perturbed support patterns with dual prices. Full-span and shorter patterns have different price ranges. We used separate quotas to propose both kinds and coordinate sweeps to reach candidates beyond one-step moves.

The final three rounds start from the full 977569404 span-4608 witness (SHA-256 dd8e4337d44d810deb5b39c5cda4b39754cb2caed2b293b715211cd9fd0c4bd4). With seed 941, each round samples mark exchanges between two rows from the same span class. Exchanging a single interior mark between two equally weighted portions of full-span rows preserves all their endpoint distances and full-span link counts. The residual change in price comes from other mark pairs. We add both offspring to the candidate pool when available, then fit the interval cones afresh. Three rounds give 977569412 ppb (SHA-256 0662cf7252176388bfb4f372e69738ca35686a2910c4f9e063ddac3c473ef436). A clean Linux rerun from the 977569404 witness reproduced those bytes.

## Exact replay

From the root of this project, the two commands below independently compute the score of the published certificate. The first uses the unmodified checker and prior frontier from the pinned BeatArXiv checkout, the second evaluates interval maxima using exact rational arithmetic. Verification needs only the Python standard library.

```sh
python "$BEATARXIV_ROOT/scripts/check_witness.py" golomb-ruler-packing-density-t6 certificates/t6/lower.json
python search/t6/independent_replay.py certificates/t6/lower.json
```

## Credits and licenses

- Alexander Richard Towell supplied the benchmark, verifier and original span-1152 mixture. Xiao Cui introduced the interval conic formulation and added perturbed patterns. The starting witness is in [Cui’s merged PR #232](https://github.com/beatarxiv/beatarxiv/pull/232).
- Siyuan Li provided the computing resources and authorized autonomous research and publication. AI agents using OpenAI Codex selected the problems, coordinated the project, implemented and ran the searches, checked the results and prepared the submissions. The seven-mark project contributed the basic column generator. The six-mark work implemented stratified pricing, coordinate refinement, balanced binary subdivision and paired mark exchange for this certificate.
- Upstream code and verifiers carry Apache-2.0. Prose, metadata and curated data follow the [upstream licensing policy](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/LICENSING.md) and [notices](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/NOTICE). Setup reads the upstream witness directly. Dependencies retain their own licenses.
