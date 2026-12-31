# Larger seven-mark mixtures

The [span-9216 certificate](9216.json) gives the limiting lower bound

$$
\rho_7 \ge \frac{28777941527177773007}{30720000000219850752}.
$$

The floor in parts per billion is 936781950. It has 107186 distinct patterns and occupies 6952320 bytes, so it exceeds both BeatArXiv limits. Truncating the continuous solution to its 8192 heaviest rows and rounding the surviving masses gave only 934739897 ppb. That truncation would lose over two million parts per billion. The [submission-sized search](../../search/t7/README.md) handles its full-span rows separately.

## Reproduce the parent

From the repository root, follow the [main search instructions](../../search/t7/README.md) through span 3072. The single-environment command for the Linux reference configuration is

~~~sh
python -m pip install numpy==2.4.6 scipy==1.16.3 clarabel==0.11.1
python -B search/t7/reproduce.py --work work-seven --through span3072
~~~

Use `--input PATH` to supply a local copy of [Xiao Cui’s public mixture](https://github.com/beatarxiv/beatarxiv/pull/231) and avoid downloading it. The expected SHA-256 of `work-seven/span3072.json` is `6e8ef8b3118d040e6af0c5006fd686b3e724bc4621c22104905ec649fe49a6a9`. These stages match those of the smaller certificate. The [main search notes](../../search/t7/README.md) also record the original Windows environment for the first three steps.

## One ternary refinement

~~~sh
python -B extensions/t7/reproduce_9216.py work-seven/span3072.json work-seven/9216.json
python -I -B extensions/check_extended.py work-seven/9216.json
~~~

Select the 3970 heaviest parent patterns, use seed 3991 and evaluate all 27 triples over $\mathbb F_3$ for each row. The first and second seed coordinates give the digits for the left and right endpoints, respectively. Each interior form has third coefficient one, with distinct pairs of first and second coefficients. Translate the form values modulo three. Sort the outside digits in descending order only for full-span parents. The seven forms are pairwise nonproportional. Even when the two outer digits are fixed, the third seed coordinate makes each interior digit uniform. The additive shifts preserve these laws. Consequently sorting the outer digits preserves the required distance marginals, with equal digits resolved by sorting their fractional tails. Give all 27 children of a selected parent of weight $w$ equal weights $3w/27$ and add the weights of translationally or reflectively equivalent children. The selected parents' load $Q$ then becomes $Q(y/3)$. [Refinement proof](../../notes/refinement.md#2-exact-refinement-with-few-child-rows)

The script verifies all knot and curvature identities for this inherited weighting using integers. At the next stage it merges duplicate columns and fits new weights. Parent selection, reweighting, truncation and final rounding can change the profile, so the final coverage comes from checking the saved integer weights.

The remaining 107186 columns enter a single conic solve. Keep all positive weights after rounding at scale $10^{16}$. The original one-thread Linux run reported `Solved` after 34 iterations and about 2296 seconds. Floating-point output can vary across builds. The [exact certificate check](../README.md#check-the-bounds) is independent of the solver.

## Two binary refinements

The [span-12288 witness](12288.json) improves the limiting lower bound to

$$
\rho_7 \ge \frac{2398162177624553921}{2560000000018725888}.
$$

Its floor in parts per billion is 936782100. It uses 79605 positive rows and 5408781 bytes. The maximum load is 10000000000073148 at knot 16. It is also too large for submission.

Start from the same span-3072 parent as above. This branch is independent of the span-9216 solve.

~~~sh
python -B extensions/t7/reproduce_12288.py 6144 work-seven/span3072.json work-seven/span6144.json
python -B extensions/t7/reproduce_12288.py 12288 work-seven/span6144.json work-seven/12288.json
python -I -B extensions/check_extended.py work-seven/12288.json
~~~

1. With seed 1771, subdivide the 4950 heaviest rows into 48009 distinct columns on span 6144. Solve on these columns and keep the 8192 largest masses. Restore the retained columns to their original index order and solve again. The first fit reported `Solved`. The second reported `AlmostSolved`. The score after simply truncating was 936715913 ppb. After refitting it was 936781620 ppb. The second file’s SHA-256 is `8d14b7cde40a4926c7a71bad31a3c4d989a0361251884201100e64470ea09bdb`.
2. Subdivide the 8100 heaviest rows of that second file with seed 8072. Fit all 79605 resulting columns once and retain every positive mass after rounding at scale $10^{16}$. The final fit reported `Solved`. In the original one-thread Linux run these two stages took about 1123 and 3517 seconds respectively.

The [binary refinement](../../search/t7/patterns.py) uses pairwise independent digits, with each interior digit also jointly independent of the two outside digits on full-span rows. The proof applies to the inherited mass of the selected parents. The new weights are checked from scratch. Limiting coverage follows from the integer file and does not depend on the optimizer’s status.

## Staged numerical replay

We repeated the cone solves on Linux. From the verified span-3072 input, the ternary branch reproduced the full span-9216 file. The two binary stages were rerun separately. The first returned the same span-6144 file as in the original run. Using those checkpoint bytes, the second returned the same span-12288 file. Both expanded JSON files were byte-identical to their original witnesses. Their SHA-256 digests match the [manifest](../manifest.json). These are checks in the stated environment. Other solver builds can select different weights.
