# Check a Golomb packing certificate in a browser

Download [index.html](../docs/index.html) and open it in a modern browser.
The file contains both witnesses, the exact arithmetic and the interface.
It works offline. All computation stays on your device. Only the links to
other work require a connection.

Choose six or seven marks, inspect a row and compare the load at its gaps
with the global maximum. To check another certificate, load a UTF-8 JSON
file or paste its contents. Every result comes from the selected witness.
The page checks the arithmetic of an **asymptotic lower bound**. It gives
no finite threshold and makes no claim of optimality.

Use `?lang=zh` for Chinese and `?t=7` or `?t=example` to choose a starting
certificate. The URL can combine them, for example `?lang=zh&t=7`.
Selecting a row on the ruler and choosing **Find this row in JSON**
highlights the corresponding object in the editor.

The comparison uses Xiao Cui’s [six-mark](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t6/submissions/2018cx_conic_977566073.json)
and [seven-mark](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t7/submissions/2018cx_grid_768.json)
certificates dated 31 December 2026. The historical scores appear only in
the interface. The exact verifier uses just the selected JSON.

## An example to check by hand

```json
{"marks":6,"span":2,"patterns":[{"pattern":[0,1,1,1,1,2],"weight":1}]}
```

The fifteen pairs give six differences of 0, eight of 1 and one of 2.
Doubling the endpoint counts gives knot loads `L = [12, 8, 2]`.
All eight links between an endpoint and an interior mark have gap 1,
so `A = [0, 8, 0]`. On the first interval the load is
`12 + 4x − 8x²`. It peaks at x = 1/4 with value 25/2.
The second interval has maximum 8. The certified fraction is
`15 / (2 × 25/2) = 3/5`, or 600,000,000 parts per billion.
Checking just the integer knots would overstate this bound.

Each pattern is a grid template for a randomized construction.
Coincident marks can occur in the template. In the packing itself,
all positive differences must be distinct within and across rulers.
The [construction and matching argument](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t6/README.md#why-the-certificate-works)
explains why the arithmetic gives a guarantee as the distance limit grows.

## Rebuild and test

Run from the repository root. Rebuilding needs Python 3.10+ and its standard
library. The first command writes the single page. The second compares it
byte for byte without writing. Use `--t6`, `--t7` or `--out` to change paths.

```sh
python browser/build.py
python browser/build.py --check
```

The numerical tests use Python 3.10+ and Node.js 18+ without any npm packages.

```sh
python browser/tests.py --js browser/exact.js --t6 certificates/t6/lower.json --t7 certificates/t7/lower.json
```

For a comparison with the two original Python checkers, add
`--ref6 /path/to/t6/verify.py --ref7 /path/to/t7/verify.py` using a trusted
local checkout of [BeatArXiv at c1cbeef9](https://github.com/beatarxiv/beatarxiv/tree/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers).
The checkers live in `golomb-ruler-packing-density-t6` and
`golomb-ruler-packing-density-t7`.

For a quick offline check, disconnect the browser from the network, open
the page and choose **Worked example**. The displayed fraction is 3/5.
Set the weight to 0 in the editor. The previous result disappears and
verification identifies the row and field. Restoring the weight to 1
restores the result. Switch languages to check that the selected row and
interval are preserved.

## Credit

Siyuan Li provided the computing resources and authorized autonomous research
and publication. AI agents using OpenAI Codex selected the problems,
coordinated the project, implemented and ran the searches, checked the
results and prepared the submissions.

The search extends [Alexander Richard Towell’s construction](https://github.com/beatarxiv/beatarxiv/pull/189)
and Xiao Cui’s work on [seven marks](https://github.com/beatarxiv/beatarxiv/pull/231)
and [six marks](https://github.com/beatarxiv/beatarxiv/pull/232).

This is an independent JavaScript implementation. The mathematical
explanation and the worked example adapt Towell’s
[BeatArXiv notes](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t6/README.md)
([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
The upstream [Python verifiers](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/LICENSING.md)
are licensed under Apache-2.0 and are used separately for comparison.
