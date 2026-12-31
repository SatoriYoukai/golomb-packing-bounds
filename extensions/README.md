# Expanded mathematical bounds

A mixture with more than 8192 rows still proves a bound on the limiting coverage. The argument takes the packing scope to infinity **after fixing the finite mixture**. None of the estimates in the [matching step](../notes/refinement.md) needs a cap on its row count independent of the chosen mixture.

All three expanded mixtures exceed the BeatArXiv witness caps of one MiB and 8192 rows. The [compact lower witnesses](../certificates/) meet both limits and have floored scores of 977569412 (six marks) and 936781888 (seven marks). The intervals pair the best expanded lower witness for each mark count with an upper bound on a finer price grid. As in the main comparison, no finite threshold or proof of optimality follows.

| Marks | Coverage interval (ppb) | Width at most (ppb) | Relative width at most (ppm) | Gap closed at least |
| ---: | ---: | ---: | ---: | ---: |
| 6 | [977569627, 977570200] | 572.381 | 0.585515 | 89.86% |
| 7 | [936782100, 936782630] | 528.929 | 0.564624 | 98.50% |

The interval endpoints are rounded outward. Widths and relative widths are rounded upward from the exact differences and ratios. The percentage improvement uses the exact gap at [BeatArXiv revision c1cbeef9](https://github.com/beatarxiv/beatarxiv/tree/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e). The [manifest](manifest.json) gives integer masses, peaks and locations, price minima, exact rational bounds and file hashes.

## Check the bounds

Recompute both endpoints of the tightest expanded intervals [online](https://satoriyoukai.github.io/golomb-packing-bounds/bounds.html) or [offline in one file](../docs/bounds.html) using the best lower and upper certificates and the same branch-and-bound search as the C++ checker.

From the repository root, use Python 3.10 or later. The lower check needs only the standard library.

~~~sh
python -I -B extensions/intervals.py --lower-only
~~~

For all files, first compile the main verifier. Windows users can use the [MSVC command](../README.md#check-all-four-bounds).

~~~sh
c++ -O3 -std=c++17 verify/minimum.cpp -o minimum
python -I -B extensions/intervals.py
~~~

The script checks the files in this appendix against its manifest, then takes the largest lower bound and the smallest upper bound for each mark count. The price checker proves each minimum over every ordered tuple, including tuples with repeated marks. To check a file with the second implementation, follow [the independent build instructions](../independent/README.md).

The [expanded lower checker](check_extended.py) enforces the same coordinate and weight conditions as the main verifier. Its input limits are 64 MiB and 500,000 rows. It computes the exact quadratic on each occupied interval by summing pair contributions and considers any interior maximum in addition to the two knots. No optimization software is used in verification.

## A second way to compute the loads

[Binary reconstruction](offset_replay.py) reuses the input parser and replaces every mark $a$ by $2a+e$, where $e$ is a fair bit. On full-span rows, sort the two endpoint bits in descending order. For each pair it suffices to enumerate 16 choices of four independent bits, two for the outside marks and two for ordinary marks. Ignore unused bits. Let $m$ count choices at a given distance after taking the absolute difference.

For the [offset law](../notes/refinement.md#offset-mixtures), the unit-weight load at the corresponding half-grid point is $m/8$, doubled at the two boundaries. A link from an outside mark to an interior mark has counts $6,8,2$ at doubled distances $2a-1,2a,2a+1$ for a grid gap $a$. This gives $3/4,1,1/4$ at the three points. Ordinary pair counts are $4,8,4$ before folding. An equal pair folds both outer counts onto the same positive distance. For the two outer marks of a full-span row the counts are $8,8$ at the last two half-grid points.

Sum these counts with the integer weights. Two knots and the midpoint determine each quadratic, whose exact maximum follows by checking the endpoints and any interior critical point. The following commands test both sizes and compare reconstruction to the main verifier on all valid six- and seven-mark rows of spans one through four.

~~~sh
python -I -B extensions/offset_replay.py certificates/t6/lower.json certificates/t7/lower.json
python -I -B extensions/offset_replay.py extensions/t6/6912.json extensions/t7/9216.json extensions/t7/12288.json
python -I -B tests/test_extensions.py
~~~

## What changed

* [Six marks](t6/README.md). A ternary refinement followed by a binary refinement produced 38796 patterns. The exact maximum lies inside a grid cell. Keeping the entire mixture improves the lower endpoint by about 214.588 ppb relative to the compact construction.
* [Seven marks](t7/README.md). Starting at span 3072, one ternary refinement gave 107186 patterns on span 9216. Two binary refinements with an intermediate refit gave 79605 patterns on span 12288 and a stronger bound. The latter is about 212.098 ppb above the compact construction.
* [Finer price grids](upper/README.md). New integer prices above grid 2560 further lower the upper endpoints. Both C++ implementations checked the 3072- and 4096-grid prices.

For the software, AI and human roles, input attributions and licenses see [the project notice](../NOTICE.md). These checks are internal.
