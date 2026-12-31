# Seven-mark search

The [released mixture](../../certificates/t7/lower.json) certifies a limiting coverage of at least **402865777247607719/430052910053520384**. The benchmark multiplies this by one billion and rounds down, giving **936781888**. There are 8192 positive integer weights on a grid of span 8128.

## Exact replay

Run these commands from the repository root. Python 3.10 or later suffices. Both checks use only the standard library and work offline.

~~~sh
python -I -B -O search/t7/audit.py --self-test
python -I -B -O search/t7/audit.py --expect 936781888
~~~

The second command reports the exact fraction, the weight sum, the maximum load and a maximizing coordinate. It also prints the SHA-256 of the certificate. The release copy has hash 4cbbf36e5347522d967a5f14f9fb835494b73fe73b2a48eae960d2d511d8b74c.

An independent comparison uses BeatArXiv at revision [c1cbeef9](https://github.com/beatarxiv/beatarxiv/tree/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e). With that checkout at the path named by BEATARXIV_ROOT, run

~~~sh
python -B "$BEATARXIV_ROOT/scripts/check_witness.py" golomb-ruler-packing-density-t7 certificates/t7/lower.json
~~~

That revision records 936758657 ppb. A newer checkout will compare against its own record. The proof that the weighted grid gives an asymptotic lower bound is in the [upstream endpoint-sorting and matching argument](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t6/README.md#why-the-certificate-works). The certificate gives neither a finite threshold nor an optimality result.

## Search replay

The seed is [Xiao Cui's 1477-row mixture](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t7/submissions/2018cx_grid_768.json). The script downloads that JSON file only and verifies its SHA-256 and score. For an offline run append the argument **--input PATH** pointing to an unchanged copy of that file. For an offline copy, the script accepts CRLF checkout line endings after normalizing them to LF for the hash check. Use a fresh work directory for each replay.

The first three stages ran on Windows x86-64 with CPython 3.10.11. In an isolated environment run

~~~sh
python -m pip install numpy==2.2.6 scipy==1.15.2 clarabel==0.11.1
python -B search/t7/reproduce.py --work run-t7 --through balanced
~~~

The remaining stages used Linux x86-64 with CPython 3.13.18. Carry the file run-t7/balanced.json to the same relative path in a fresh Linux work directory and run

~~~sh
python -m pip install numpy==2.4.6 scipy==1.16.3 clarabel==0.11.1
python -B search/t7/reproduce.py --work run-t7 --after balanced
~~~

A one-environment replay uses the same command without **--after balanced**, starting from an empty directory. Every optimizer solve uses one thread. The exact audit always recomputes the certificate from the integers. Platform differences in floating-point solves can affect prices, later columns, rounded weights and the final score. Use the released certificate for a platform-independent numerical claim.

| Stage | Span | Solves | Seed | Parent rows before refinement | Retained | Candidates added per round | Reference ppb |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| reweight | 768 | 1 | — | — | — | — | 936761767 |
| nearby | 768 | 12 | 731 | — | 1800 | 420 | 936763643 |
| balanced | 768 | 15 | 731 | — | 1500 | 900 | 936764968 |
| span1536 | 1536 | 5 | 882 | 1510 | 3100 | 1300 | 936776675 |
| span3072 | 3072 | 2 | 1221 | 2850 | 5500 | 2300 | 936780358 |

The search reweights the seed and adds local perturbations with favorable dual prices. Single marks, groups of marks and random subsets can move. Patterns are translated and folded under reflection. The balanced stage and the two subsequent refinement stages give short rows and full-span rows separate priorities, damping the influence of large price jumps on rare endpoint links. This pricing rule is heuristic. Each saved candidate uses positive weights rounded at scale $10^{16}$ and is ranked by its exact coverage.

### Last search stage on span 8128

After the span-3072 stage the code uses two dyadic refinements. The first takes 4950 parent rows with seed 1771 and solves the full span-6144 conic problem once. The resulting masses and dual prices guide a separate construction of the full-span rows. The second takes 4980 parent rows from span 3072 with seed 8827. After merging duplicates within that refinement, the code initializes one random stream with seed 8828 and makes two passes. In each pass it draws a fresh integer shift $u$ uniformly from 0 through 6143, independently across rows. It uses that shift for all seven coordinates within the row and replaces each coordinate $x$ by $\lfloor(8128 x + u)/6144\rfloor$. It folds the rows by reflection, merges duplicates and keeps only ordinary rows of span less than 8128. The common-shift step is heuristic.

The reference full-span rows have five interior marks. Folding an interior position $x$ to $\min(x,N-x)$ records the endpoint links in one half of the interval. The search targets 650 equally weighted rows. It rounds the smoothed folded counts to give exactly $4\cdot 650$ side sites and $650$ central sites. The smoothing uses a Gaussian with standard deviation 10.0 grid steps. A systematic sample of reference rows initializes their positions by rank. In each of 5 sweeps, five linear assignment problems redistribute the prescribed sites and choose their orientations according to pair prices. Sampling and site permutation use seed 481.

Before the first sweep and after every sweep, a second search redistributes these folded sites in rank order. Write $m=N/2$. For $r$ rows use each integer in $(a,d]$ and $(b,c]$ once for side sites, allowing overlap. Use $(e,m]$ and $(f,m)$ for central sites. Setting $d=4r+a+b-c$ and $f=N-1-r-e$ enforces the two totals. Coordinate search moves the band boundaries using interpolated pair prices and a predicted cost for each smoothed jump. This proxy ranks candidates. It does not enter the exact verification.

The code then splits a small number of rows to smooth isolated jumps in the integer link profile. On either side of a jump, the $j$th site of the higher side can transfer a fraction $(h+1-j)/(2h+1)$ to its mirror site across the jump. Here $1\le j\le h\le 9$, and the width is restricted near other jumps. A shared uniform threshold realizes all split probabilities on any one row. This gives 704 full-span rows of total mass $1/2$.

Fix those rows. Let $q_i$ be the link differences defined below and $q_i^+=\max(q_i,0)$. For any $r_i\in[0,1]$, it suffices to reserve slack $q_i^+ r_i^2$ at knot $i$ and $q_i^+(1-r_i)^2$ at knot $i+1$. Take the larger of the two reservations at a shared knot. The square-root inequality below then holds on every interval. With positive knot prices $p_i$, the choice $r_i=p_{i+1}/(p_i+p_{i+1})$ minimizes the price of that interval's reservation alone. The implementation uses interpolated reference prices with boundary factors removed and a small positive floor.

After subtracting these reservations and the loads of the fixed rows, all remaining constraints are linear in the ordinary masses. The first LP uses the entire ordinary support. The second LP reweights the 7488 heaviest ordinary rows. The code rounds the combined weights, computes the true peak and keeps the better exact coverage. The final certificate does not depend on the estimated prices or on numerical feasibility of the search solver.




## The conic constraints

Write $L_i$ for the weighted number of gaps of size $i$, doubled at $0$ and $N$. On full-span rows each interior mark $a$ contributes the row weight to both $A_a$ and $A_{N-a}$. Write $q_i=A_{i+1}-A_i$. On interval $i+x$ the load is

$$
Q_i(x)=(1-x)L_i+xL_{i+1}+x(1-x)q_i .
$$

Normalize the peak to at most one and put $s_i=1-L_i$. The endpoints require $s_i\ge0$. Dividing the interior constraints by $x(1-x)$ gives

$$
q_i\le\inf_{0<x<1}\left(\frac{s_i}{x}+\frac{s_{i+1}}{1-x}\right)
=(\sqrt{s_i}+\sqrt{s_{i+1}})^2 .
$$

Introduce a free variable $z_i$ and impose $q_i\le s_i+s_{i+1}+z_i$ together with

$$
\left\|(s_i-s_{i+1},z_i)\right\|_2\le s_i+s_{i+1}.
$$

Clarabel maximizes total weight under these constraints. For the final integer weights the audit instead finds the peak $D$ by checking every knot and each interior maximum, then returns $21\sum w/(ND)$.

## Sparse grid refinement

To refine by a factor $b$, replace each coarse mark $a_i$ with $ba_i+e_i$, translate the minimum back to zero, and sort. The digits are uniform from $0$ to $b-1$. On a full-span row sort just the two endpoint digits in descending order before placing them. Require pairwise independence before this sort and, on a full-span row, joint independence of the two endpoint digits with each one interior digit.

For $b=2$ a short row uses the seven nonzero linear forms in three independent bits, hence eight samples. A full-span row uses four independent bits. Its endpoint forms are the first two coordinates, and the five interior forms are distinct and outside their span. This gives sixteen samples. Optional translations of individual interior bits preserve the required marginal laws.


To see why the restricted digit ensemble works, decompose a uniform offset in a block of size $bM$ into a high digit and an independent remainder modulo $M$. Each pair of marks has the same displacement law as under independent offsets. For an endpoint and an interior mark the relevant high-digit marginal involves three digits, which explains the extra condition. If the high endpoint digits tie, sorting their remainders is exactly the full-span rule on the refined row. If they differ, their order is already fixed. Interior ties can be sorted because the remaining offsets are exchangeable.

Thus each coarse row of weight $w$ can be replaced by $m$ sampled rows of weight $bw/m$ each. The induced load agrees at the rescaled coordinate on the dense set of interior offset ratios and hence everywhere by continuity. The total weight and span both scale by $b$. The implementation clears denominators and uses integer arithmetic to compare all rescaled knots and quadratic coefficients, which determine every interval polynomial. This identity applies to the selected parents before reoptimization. Discarding parents or limiting support can lower the score, so every retained result is checked again.

### More than seven marks

The construction scales to any fixed number $t\ge3$ of marks and prime-power refinement factor $b$. Identify the field elements with the digits $0,\ldots,b-1$ in any fixed order. Choose a uniform seed in $\mathbb F_b^d$ and take one representative linear form from each of several distinct projective classes. There are $H_d=(b^d-1)/(b-1)$ classes. Distinct classes give independent uniform pairs because the two forms are linearly independent.

For a short row, choose $d$ minimal with $H_d\ge t$. For a full-span row choose $d$ minimal with $H_d-(b+1)\ge t-2$. Use two independent endpoint forms. Their span contains $b+1$ projective classes. Each remaining form can be chosen outside that span, so its joint map with the endpoint forms has rank three. Deterministic translations of the field outputs leave these uniform laws unchanged. The number of samples per parent is $b^d=O_b(t)$. Common denominators in the refined weights can be cleared by a single scaling. This existence statement imposes no file-size or weight bound on the rescaled result.

## Provenance

The seven-mark seed comes from [Cui's contribution #231](https://github.com/beatarxiv/beatarxiv/pull/231), extending [Alexander Richard Towell's original mixture](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t7/submissions/queelius_grid.json). Cui's [six-mark contribution #232](https://github.com/beatarxiv/beatarxiv/pull/232) motivated the interval SOCP. Siyuan Li provided the computing resources and authorized autonomous research and publication. AI agents using OpenAI Codex selected the problems, coordinated the project, implemented and ran the searches, checked the results and prepared the submissions.

BeatArXiv identifies its data and prose as [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and its code as Apache-2.0 under its [licensing policy](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/LICENSING.md). The scripts here are covered by this repository's [Apache-2.0 license](../../LICENSE). The search uses NumPy, SciPy and Clarabel, installed separately.
