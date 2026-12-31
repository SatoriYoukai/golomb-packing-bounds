# Verification measurements

These measurements concern verification of the four released files. Reproducing the optimizations is a separate task described in [the search notes](../search/README.md).

## Exact computations

The lower check adds every pair's load on its one or two incident cells and takes the maximum of each quadratic. With the released integer weights, the maxima and their locations are

| Marks | Span | Positive rows | Maximum load | Maximizing position |
| ---: | ---: | ---: | ---: | ---: |
| 6 | 4608 | 8110 | 39413930000251002074071/3941393 | 4377969081/3941393 |
| 7 | 8128 | 8192 | 10000000000014192 | 1 |

The six-mark maximum lies inside a cell. Checking just the knots would underestimate this load. The [manifest](../manifest.json) contains the knot maxima and exact coverage fractions. Run `python -I -B benchmarks/compare.py` after `python -I -B check.py` for the exact widths and relative errors against the pinned records.

For the upper checks each grid has width 2560. The two search implementations agree on the minimum of every price vector. They can return different attaining rows.

| Marks | All ordered rows including repetitions | Minimum | One attaining row |
| ---: | ---: | ---: | --- |
| 6 | 921,640,295,088,513 | 9,999,999,999,996 | 0, 96, 644, 1645, 2086, 2346 |
| 7 | 394,154,832,866,187,393 | 9,999,999,977,057 | 0, 149, 456, 1359, 1742, 2325, 2495 |

The seven-mark minimum differs from the numerical target of $10^{13}$. Using that target as the denominator would give an unjustifiably strong bound. Both checkers compute their own minimum and verify the charge of a minimizing row.

## Wall times

Single-threaded runs on a shared AMD Ryzen 7 5800, Windows x64, Python 3.10.11 and MSVC 19.43.34810. Times vary with system load. The upper times include process launch and Python checks. The last three rows are from the same verification series. A later pass of the default integrated checker after a file-read guard change took 1.78 s and 6.75 s for the two upper files and visited exactly the same numbers of boxes.

| Check | Six-mark seconds | Seven-mark seconds | Six-mark boxes | Seven-mark boxes |
| --- | ---: | ---: | ---: | ---: |
| Python, lower certificates | 0.22 | 0.29 | — | — |
| Primary upper checker | 1.55 | 5.55 | 52,483,662 | 141,731,694 |
| Primary upper checker, both orientations | 2.91 | 12.91 | 107,850,878 | 310,026,928 |
| Independent upper checker | 2.70 | 7.81 | 46,197,065 | 100,609,731 |

The primary checker splits every coordinate simultaneously and exploits ordered offsets within equal cells. The [independent checker](../independent/README.md) splits one interval at a time, uses convex hulls to select supporting lines and examines both orientations. A box has a different meaning in the two computations. The counts show the size of each traversal and do not give a speed ratio.

## Replay

From the repository root on Linux or macOS,

~~~sh
c++ -O3 -std=c++17 verify/minimum.cpp -o minimum
python -I -B check.py
python -I -B check.py --no-reversal
c++ -O3 -std=c++17 independent/minimum_independent.cpp -o independent/minimum_independent
python -B independent/test_small.py independent/minimum_independent
python -I -B independent/check_prices.py independent/minimum_independent certificates/t6/upper.json certificates/t7/upper.json
~~~

Windows build commands are in the [main](../README.md#check-all-four-bounds) and [independent](../independent/README.md#build-and-run) instructions. The counts in this table use the price files as shipped. All tests run without the search solvers.
