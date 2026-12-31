# Bounds for the limiting density of Golomb ruler packings

How much of $\lbrace 1,\dots,U\rbrace$ can a family of integer rulers cover if each ruler has $t$ marks and no distance can occur twice, even on different rulers? Write $\rho_t$ for the limiting covered fraction as $U$ tends to infinity.

We give **two-sided bounds for six and seven marks**. Each lower certificate is a finite mixture of grid patterns. Each upper certificate assigns integer prices to distances. A small verifier recomputes all four bounds without a numerical solver.

| Marks | Coverage interval (ppb) | Width at most (ppb) | Lower score gain | Gap closed at least |
| ---: | ---: | ---: | ---: | ---: |
| 6 | [977569412, 977570232] | 818.535 | +3339 | 85.50% |
| 7 | [936781888, 936782685] | 795.924 | +23231 | 97.75% |

Interval endpoints in the table are rounded outwards. The widths are upper estimates calculated from the exact fractions before rounding. A part per billion (ppb) means $10^{-9}$ in covered fraction. The gain in the BeatArXiv score is the difference of the two lower endpoints after flooring in ppb.

Both intervals have relative width below one part per million. Dividing the width by the lower endpoint gives at most 0.837316 ppm for six and 0.849636 ppm for seven.

The comparison uses [BeatArXiv at c1cbeef9](https://github.com/beatarxiv/beatarxiv/tree/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e). Its lower records were **977566073** for [six marks](https://github.com/beatarxiv/beatarxiv/pull/232) and **936758657** for [seven](https://github.com/beatarxiv/beatarxiv/pull/231), both by Xiao Cui. The reference upper prices are from [Alexander Richard Towell](https://github.com/beatarxiv/beatarxiv/pull/189). The gap closed is measured against these exact rational endpoints. The bounds leave both values open and give no threshold or explicit packing for any specified finite $U$.

## Larger mixtures and finer prices

The [research appendix](extensions/README.md) narrows the relative widths to at most **0.585515 ppm** for six marks and **0.564624 ppm** for seven. It uses 4096-grid prices and mixtures that exceed the benchmark limits of 8192 rows and one MiB. The table above and the lower-bound browser checker use the submission-sized files. A [staged numerical replay](benchmarks/replay.md) reproduced the four files in the main manifest byte for byte.

Recompute both endpoints of the tightest expanded intervals [online](https://satoriyoukai.github.io/golomb-packing-bounds/bounds.html) or [offline in one file](docs/bounds.html) using the best lower and upper certificates and the same branch-and-bound search as the C++ checker.

## Check a lower bound in a browser

Open the [live checker](https://satoriyoukai.github.io/golomb-packing-bounds/) or [the offline page](docs/index.html) from a downloaded copy of this repository. It embeds both lower certificates, evaluates their interval maxima exactly, and accepts another certificate from a local file. English and Chinese are available. The [browser guide](browser/README.md) includes an example that can be checked by hand.

## Check all four bounds

Use Python 3.10 or newer. For the lower bounds alone, run

~~~sh
python -I -B check.py --lower-only
~~~

The upper bounds also require a C++17 compiler. On Linux or macOS run

~~~sh
c++ -O3 -std=c++17 verify/minimum.cpp -o minimum
python -I -B check.py
~~~

In an x64 Visual Studio Developer Command Prompt on Windows run

~~~bat
cl /nologo /O2 /EHsc /std:c++17 verify\minimum.cpp /Fe:minimum.exe
python -I -B check.py
~~~

The check compares computed fractions and file hashes with [manifest.json](manifest.json). A different solver or platform can find different weights. None of the numerical software used in discovery is loaded by this check.

~~~sh
python -I -B check.py --json
python -I -B check.py --no-reversal
python -I -B benchmarks/compare.py
python -B -m unittest discover -s tests -v
python -I -B browser/build.py --check
~~~

The first command gives the maximizing load position, a row attaining each price minimum, and the number of boxes examined. The second checks both orientations using the same algorithm. A [separate C++ checker](independent/README.md) also recomputes both minima using a different partition and supporting lines. The third compares the checked manifest to the pinned bounds using rational arithmetic. The tests include published prices, 96 small exhaustive comparisons with the C++ search, 518 profile identities under refinement, and examples of local repair. The final command checks that the offline page embeds the exact same lower files.

To evaluate another file, supply its path, for example `python -I -B check.py new.json --json`. This bypasses the bundled manifest. Lower files allow 8192 rows and at most one MiB. Price files for this checker use $1\le n\le4096$ and the [stated integer limits](notes/price-search.md#termination-and-arithmetic). Runtime on arbitrary prices can be much larger than [the measured times for these files](benchmarks/README.md).

## Exact endpoints

| Marks | Lower mixture | Upper prices |
| ---: | --- | --- |
| 6 | [59181853298387150104835915/60539796480385539185773056](certificates/t6/lower.json) | [834193264099931/853333333332992](certificates/t6/upper.json) |
| 7 | [402865777247607719/430052910053520384](certificates/t7/lower.json) | [11990818333490661/12799999970632960](certificates/t7/upper.json) |

## Why the certificates work

**Lower bounds.** A pattern may repeat marks. Independent offsets separate the marks, and a matching theorem then supplies many disjoint sets of distances. A full-span row needs special treatment. Its two endpoints must be unique. Only their offsets are sorted, placing the larger offset on the left. The resulting pair loads are quadratic between knots. A peak can occur in the interior, so [check.py](check.py) tests the stationary point whenever needed. The [derivation](notes/refinement.md) includes the passage to actual integer rulers and explains why the finite bounds approach the continuous optimum.

**Upper bounds.** All sorted rows count here, including repeated endpoints. The minimum total price of a row certifies a bound by common-shift rounding. Our [ordered-box search](notes/price-search.md) uses affine lower bounds for pair costs. It minimizes the resulting linear form exactly on each block of ordered offsets, skipping whole boxes when the lower bound rules out improvement. The emitted minimizing row supplies the other inequality.

## Reuse and search

* The [six-mark](search/t6/README.md) and [seven-mark](search/t7/README.md) searches add new patterns using dual prices and solve the interval cone constraints introduced by Cui. Both use sparse digit refinements to move to finer grids. The six-mark search finishes with paired mark exchanges. The seven-mark search assigns full-span links and solves a residual linear program for the other rows.
* The [upper search](search/upper/README.md) uses the exact minimum program to generate constraints for a numerical LP. Each resulting integer price vector can be verified separately.
* [Sparse refinement and compression](notes/refinement.md#2-exact-refinement-with-few-child-rows) give a linear bound on the number of child rows for each fixed prime-power subdivision, and at most $N+\lfloor N/2\rfloor$ rows for a width-$N$ profile after exact compression. Large denominators can exceed a submission format's limits.
* [Local repair](notes/repair.md) turns knot bounds into interval bounds by reducing weights only where needed. [A short script](search/README.md) implements the repair. The notes also give sufficient regularity conditions for second-order convergence. We have not established these conditions for either number of marks.

## Credit and licenses

Siyuan Li provided the computing resources and authorized autonomous research and publication. AI agents using OpenAI Codex selected the problems, coordinated the project, developed and ran the methods, reviewed the results and handled the submissions. Those checks are internal. See [credits, input hashes and provenance](NOTICE.md) and [citation metadata](CITATION.cff).

Code is distributed under [Apache-2.0](LICENSE). Data and prose are distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with upstream credits and terms in [NOTICE.md](NOTICE.md).
