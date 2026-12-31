# Proving a price bound by searching sorted boxes

For a price vector $w$ on $0,\ldots,n$, write

$$
 E(x)=\sum_{0\le i<j<t} w_{x_j-x_i},
 \qquad B=\min_{0=x_0\le \cdots\le x_{t-1}\le n} E(x),
$$

where the $x_i$ are integers. Repetitions are allowed even at both endpoints. If $w$ is nonnegative and $B>0$, the [common-shift argument](refinement.md#integer-grid-prices) gives

$$
\rho_t\le\frac{\binom t2\left(2\sum_{d=0}^n w_d-w_0-w_n\right)}{2nB}.
$$

This argument appears in the [fixed derivation](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t6/README.md#checking-a-separate-upper-bound) of [Alexander Richard Towell](https://github.com/beatarxiv/beatarxiv/pull/189). It reduces the upper-bound problem to one finite minimum. A low-energy row by itself only gives an *upper* bound on $B$. We establish the reverse inequality by covering the entire grid with boxes, examining rows directly, exploiting reflection symmetry or excluding boxes by a rigorous lower bound. This computation uses only integers. It makes no assumption about smoothness or convexity of the prices.

## The tree

At side $s=2^k$ the box labels $b_i=\lfloor x_i/s\rfloor$ are nondecreasing. The root side is the smallest power of two strictly greater than $n$. To halve the side, replace each label $b_i$ by $2b_i$ or $2b_i+1$, keeping every sorted sequence of labels within the new grid and fixing $b_0=0$. This covers each row exactly once because every label has a unique parent. At side one we can read off the row and charge all its distances.

Reflecting in the actual span, $x_i\mapsto x_{t-1}-x_{t-1-i}$, preserves the multiset of distances and swaps the two outside gaps. At least one orientation satisfies $x_1+x_{t-2}\le x_{t-1}$. Thus we may omit a box when

$$
 s(b_1+b_{t-2})>\min(n,s(b_{t-1}+1)-1).
$$

Ties remain. The option `--no-reversal` omits this test entirely.

## A lower bound for one box

Write $x_i=s b_i+u_i$. Here $u_0=0$ and $0\le u_i\le r_i=\min(s-1,n-sb_i)$ for $i>0$. Equal labels require ordered offsets. Distinct labels force the correct order automatically.

For the pair $i<j$ put $d_0=s(b_j-b_i)$. The actual distance is $d_0+u_j-u_i$. We use the following enclosing interval $[l,h]$.

* For $i=0$ take $l=d_0$. Otherwise take $l=\max(0,d_0-s+1)$.
* In both cases take $h=\min(n,d_0+s-1)$.

Choose an integer slope $a$ by truncating $(w_h-w_l)/(h-l)$ towards zero, taking $a=0$ for $l=h$. Then compute

$$
 c=\min_{l\le d\le h}\left(w_d-a(d-d_0)\right)
$$

by scanning **every integer** in the interval. Regardless of the slope, $c+a(u_j-u_i)$ is a lower bound for the charge to this pair. Any two pairs with the same anchor, side and origin flag can reuse this calculation. We precompute these lines at all levels.

Sum these affine bounds over the pairs to give $c_{\rm sum}+\sum_{i=1}^{t-1} g_i u_i$. Consider one block $p,\ldots,q$ of equal labels among indices $1,\ldots,t-1$. Its offsets satisfy $0\le u_p\le \cdots\le u_q\le r$, with common $r$. On writing the offsets as cumulative sums of nonnegative increments, the increment starting at $j$ costs $\sum_{i=j}^q g_i$ per unit. At most $r$ units can be used. The minimum for that block is therefore

$$
 r\min\left(0,\min_{p\le j\le q}\sum_{i=j}^q g_i\right).
$$

This value is attained by taking a suffix of upper endpoints and a prefix of zeroes, possibly all zero. Adding these block minima to $c_{\rm sum}$ gives the box bound. The common mark at the origin never varies, even when the next few marks also have label zero.

## Termination and arithmetic

The standalone [program](../verify/minimum.cpp) initializes the incumbent to the energy of the all-zero row. It can stop descending into any box with lower bound at least the incumbent. The incumbent always belongs to an actual row. At the end every other row has either been charged directly, excluded by the lower bound or represented by its reversal. This proves global minimality.

The [shared implementation](../verify/price_search.hpp) can also collect rows of charge at most a cutoff $T$ during the optional search. With integer energies, its pruning test is that the bound strictly exceed $\max(B_{\rm current}-1,T)$. The standalone call uses $T=-1$. With reversal pruning enabled, collection only sees the orientations satisfying the outside-gap test. Limiting the number of rows stored does not affect the minimum.

Both the Python and C++ checkers require $t\in\lbrace6,7\rbrace$, $1\le n\le4096$ and nonnegative integer prices. Let $W=\max_d w_d$. Inputs must satisfy

$$
128(n+1)W\le 2^{63}-1 .
$$

Each slope has magnitude at most $W$. Every product $a(d-d_0)$ has magnitude at most $nW$, so each candidate intercept has magnitude at most $(n+1)W$. There are at most $21$ pairs. The sum of absolute offset coefficients is at most $42W$ since a slope occurs at most twice. This also bounds all suffix sums, and the sum of absolute block corrections is at most $42nW$. Every partial accumulation in the box calculation is therefore bounded in magnitude by $21(n+1)W+42nW$. Direct energy evaluations are at most $21W$. Subtracting one from the nonnegative incumbent is safe even at zero.

The largest side is $8192$ and the depth is at most $13$. All label, distance and array-index calculations fit in signed 32-bit integers. In particular the [optional search wrapper](../search/upper/oracle.cpp) caps the number of stored rows at $10^7$, so the output array uses at most $7\cdot 10^7$ mark entries. A single level contains at most $\binom{n+t-1}{t-1}\le\binom{4102}{6}=6592537698782475265$ boxes, since labels are sorted with repetition and the first one is fixed. Each per-level counter and the leaf counter therefore fit in signed 64 bits. Python sums counters across levels, verifies the charge of the reported minimizing row independently and computes the final rational number using arbitrary precision.
