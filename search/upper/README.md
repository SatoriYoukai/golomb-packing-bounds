# Finding integer price certificates

To check a supplied price vector, use [the standalone verifier](../../README.md#check-all-four-bounds). The search below is optional. It needs NumPy, SciPy, HiGHS and a shared library built from the same [ordered-box algorithm](../../notes/price-search.md).

## Reproduce the searches

From the repository root in a fresh Python environment, run

~~~sh
python -m pip install numpy==2.4.6 scipy==1.16.3 highspy==1.16.1
c++ -O3 -std=c++17 -shared -fPIC search/upper/oracle.cpp -o search/upper/oracle_native.so
python -B search/upper/reproduce.py 6 --work work/prices
python -B search/upper/reproduce.py 7 --work work/prices
~~~

These commands target Linux. On macOS replace `-shared` by `-dynamiclib`, keeping the same output filename. On Windows build the bridge in a Visual Studio x64 Developer Command Prompt with

~~~bat
cl /nologo /O2 /EHsc /std:c++17 /LD search\upper\oracle.cpp /Fe:search\upper\oracle.dll
~~~

The reference environment was Google Colab CPU, Linux x86-64, Python 3.13.18, GCC 13.3.0 and the package versions above. Each solve used one thread. The driver refuses to replace a price file. Use a fresh working directory or resume with `--after GRID` at an existing checkpoint. For example, a shorter test is

~~~sh
python -B search/upper/reproduce.py 7 --work work/small --through 432
python -I -B check.py work/small/t7-432.json
~~~

The last command requires the standalone checker to be compiled separately. Search times below are elapsed seconds to the end of each reference stage or to the recorded checkpoint, rounded to one decimal. They exclude earlier stages. The final seven-mark vector was saved at zero-based step 11, so the driver uses twelve evaluations at that width. The LP solver may continue working after a vector is saved.

| Marks | Grid | Upper fraction in ppb (approx.) | Time (s) | SHA-256 prefix |
| ---: | ---: | ---: | ---: | :--- |
| 6 | 720 | 977570963.12958 | 30.4 | `032da3d77025` |
| 6 | 1152 | 977570455.47940 | 275.5 | `4bb43e9eac30` |
| 6 | 1456 | 977570367.25079 | 182.4 | `4ff4182dbe91` |
| 6 | 2048 | 977570271.32900 | 534.5 | `233f765d1fe8` |
| 6 | 2560 | 977570231.36750 | 900.9 | `68313416cd68` |
| 7 | 432 | 936785530.66502 | 10.0 | `5613d94b1c4e` |
| 7 | 768 | 936783538.92673 | 71.5 | `e576825571b2` |
| 7 | 1280 | 936782934.47143 | 353.2 | `b307da893e11` |
| 7 | 1536 | 936782830.18748 | 206.6 | `b6090383714e` |
| 7 | 2560 | 936782684.45322 | 1441.1 | `c87ca7179bf1` |

Floating-point LP decisions, interpolation and the ordering of tied columns can vary across platforms. Compare intermediate file hashes to locate divergence. Numerical replay is a search experiment. A bound depends only on its final integers and the exact verifier.

## Strategy

1. Start from [Towell's pinned prices](../../NOTICE.md#exact-inputs), or a previous output. For a previous output, scale the attained minimum to $B_0=10^{13}$. Interpolate to the next grid with a piecewise cubic Hermite interpolant, round and clip at zero to give a base $v$.
2. Write the numerical prices as $v+10^6 z$. Minimize the sum of the coordinates of $z$, counting the two endpoints at half weight. Constrain the prices to be nonnegative and $|z_i|$ to be at most the trust radius. Set the target charge of every row to $B_0$. Only a subset of the row constraints is present in the LP at any one time.
3. Round the proposed prices to integers. Use the exact minimum routine to get the true minimum and a sample of cheap rows, adding those constraints in batches. The first pass samples near the target and subsequent passes sample below it. For larger experiments `--pool K` can divide the returned rows into $K$ blocks and include a cheapest row for each distance in each block, with any random fill drawn from seed 729.
4. Evaluate every trial using its true minimum. Save the vector with the smallest **exact** upper fraction seen. A missed LP constraint may hurt the bound. It cannot falsely improve the certified fraction because the integer search still proves the minimum on the entire grid.

The bridge may return only part of the rows below a cutoff. This storage cap applies to the new constraints, never to the calculation of the minimum. The search makes no claim that its LP or the final grid prices are optimal.

To try another resolution, use the lower-level driver. For example,

~~~sh
python -B search/upper/generate.py 7 768 work/other.json --src work/small/t7-432.json --trust 50 --cycles 60
~~~

Use grids no larger than 4096, inspect the printed solver status and check the resulting file independently. Runtime depends strongly on the starting prices.
