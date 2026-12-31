# Sparse refinement and two finite hierarchies for ruler packing

This note gives a way to increase the resolution of a packing certificate while preserving its entire distance load. It also explains how to compress a mixture with many rows and how the lower and upper constructions enclose the same continuous problem. The bounds in the repository use exact rational certificates. No regularity assumption on an optimizer is needed for any of those bounds.

## Setting and provenance

A ruler has $t\ge3$ distinct integer marks and therefore $C=\binom t2$ unordered pairs. All positive differences within a ruler and across the family must be distinct and at most $U$. Write $P_t(U)$ for the largest number of differences covered. Set

$$
\rho_t=\lim_{U\to\infty}\frac{P_t(U)}{U}.
$$

Ma and Yi proved that $P_t(U)/U$ tends to one for $3\le t\le5$ and obtained a positive lower bound on the asymptotically uncovered fraction for every fixed $t\ge6$. [Ma and Yi, Theorems 1.1 and 3.1](https://arxiv.org/abs/2608.13739v1).

The existence argument, the grid mixture with sorted outside offsets and the common-shift price bound below appear in [Alexander Richard Towell, BeatArXiv PR 189](https://github.com/beatarxiv/beatarxiv/pull/189). We use the [fixed version of his derivation](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t6/README.md#why-the-certificate-works). [Xiao Cui, PR 232](https://github.com/beatarxiv/beatarxiv/pull/232) gave the second-order cone formulation for the interval constraints. The searches use these ingredients. Our extensions here are the sparse digit lift, compression, the nested formulation and a conditional rate estimate. We make no claim of priority for the underlying orthogonal arrays, conic Carathéodory theorem or interpolation estimates.

## 1. The continuous problem

Write $X=\lbrace x\in\mathbb R^t:0=x_1\le\dots\le x_t\le 1\rbrace$. For a finite nonnegative measure $\mu$ on $X$, its distance load $\Lambda_\mu$ is the sum, over $i<j$, of the pushforward measures under $x\mapsto x_j-x_i$. Write $\lambda$ for Lebesgue measure on $[0,1]$. We will show

$$
\boxed{\displaystyle
\rho_t=C\max_{\Lambda_\mu\le\lambda}\mu(X)
=C\inf_{p}\int_0^1 p(s)\,ds,}
$$

where the infimum ranges over continuous $p\ge0$ with $\sum_{i<j}p(x_j-x_i)\ge1$ for every $x\in X$. Weak duality follows by integrating the pointwise inequality against $\mu$. The maximum exists by weak compactness. Indeed $C\mu(X)\le1$, $X$ is compact, and domination by $\lambda$ is closed under testing against all continuous nonnegative functions. This statement does not assert that the price infimum is attained.

### Integer grid prices

For a grid of positive integer width $n$, let $F_n$ be the maximum total mass of nonnegative weights on **all** ordered rows $0=b_1\le\dots\le b_t\le n$ of integers. The raw weighted counts of the $\binom t2$ gaps are bounded by $1/2$ at $0,n$ and $1$ at the other knots. Repeated endpoints are permitted here. Put $U_n=CF_n/n$.

Finite LP duality expresses $U_n$ as the minimum of $C\int p$ over nonnegative prices that are linear between consecutive knots $j/n$ and charge each grid row at least one. To see why the grid constraints suffice, for $x\in X$ replace every $x_i$ by $\lfloor nx_i+r\rfloor$ with the **same** uniform $r\in[0,1)$. The rounded gap is one of the two integers bracketing $n(x_j-x_i)$, with the interpolation probabilities. Its expected price equals $p(x_j-x_i)$. The grid constraint therefore gives the required inequality on all of $X$. Conversely we can restrict to grid points. Integration of the interpolant gives the endpoint half weights.

For any nonnegative integer vector $w=(w_0,\dots,w_n)$ let $B$ be the minimum of $\sum_{i<j}w_{b_j-b_i}$ over those rows. If $B>0$, interpolating $w/B$ yields

$$
U_n\le\frac{C(2\sum_jw_j-w_0-w_n)}{2nB}.
$$

A family of actual rulers, normalized by $U$, pays at least one per ruler under any admissible continuous price. Its total payment is at most $\sum_{d=1}^U p(d/U)$ because the differences are distinct. After division by $U$ and passage to the Riemann integral this gives $\limsup P_t(U)/U\le C\inf\int p$.

### Offset mixtures

At positive integer width $N$ impose one extra condition on rows. Whenever $b_t=N$, the endpoints $0,N$ must each occur once. Give each row weight $r_b\ge0$. Draw independent uniform offsets $V_i\in[0,1)$ and add them to the marks. On a full-span row sort **only the two outside offsets**, putting the larger first and the smaller last. Sort the resulting marks, translate the smallest to zero and divide by $N$. The points then lie in $X$. Repeated interior grid marks are allowed.

Let $Q$ be the weighted sum of the distance densities **before** division by $N$. For each distance $j$ let $L_j$ count its weighted multiplicity, doubled at $0$ and $N$. A full-span row also contributes $r_b$ to $A_a$ and $A_{N-a}$ for each interior mark $a$, including both counts if they coincide. Thus $A_0=A_N=0$. A continuous version of the density on $[0,N]$ is

$$
Q(k+x)=(1-x)L_k+xL_{k+1}+x(1-x)(A_{k+1}-A_k),
\qquad 0\le x\le 1,\quad 0\le k<N .
$$

An ordinary pair gives a linear hat. Equal grid marks give twice its right half by folding. The two outer marks of a full-span row give twice the left half of the hat at $N$. For a link of grid length $a$ between an outside and an inside mark, the density at $a-1+x$ equals $2x-x^2$, and at $a+x$ it equals $(1-x)^2$, for $0\le x\le1$. These follow by integrating the density $2v$ of the larger outside offset, or by reflecting for the smaller one. Subtracting the ordinary hat gives the two opposite quadratic corrections in $Q$. Sorting ties and translating never change the multiset of absolute pair distances.

Put $S=\sum_b r_b$, $D=\max Q$. The measure on $X$ with row masses $r_b/(ND)$ has load at most $\lambda$ for $D>0$. It has objective $CS/(ND)$. Let $L_N^{\ast}$ be the maximum of $CS/N$ over these rows with real weights and $Q\le1$. This maximum exists since $\int_0^N Q=C S$ bounds the weights and the feasible set is closed. The same value is the supremum over rational weights, by approximating the weights from below. Clearing denominators preserves the ratio $CS/(ND)$.

Fix a mixture with $S>0$ while $U$ tends to infinity. To pass to integral rulers, use Towell's discrete version of the same offsets with $M=\lfloor U/N\rfloor$. Replace each $b_i$ by $M b_i + v_i$ with $0\le v_i<M$ integer, sorting outside offsets as above. Give each of the $M^t$ ordered offset draws from row $b$ mass $M r_b/(D M^t)$. At a positive integer distance $d<MN$ the load is $Q(d/M)/D$. For a sorted-endpoint link, the count of draws with larger outside offset $u$ is $2u+1$, and summing this over the possible $u$ gives the same quadratic kernels. At $MN$ the full-span outer pair contributes only half the doubled endpoint load.

Discarding repeated marks or equal absolute distances within one draw costs $O(1)$ total mass. For each fixed row, every collision forces one of finitely many nontrivial linear equalities on the offsets, each having probability $O(1/M)$. Sorting the outside pair costs at most a factor two. In the hypergraph on distances $1,\dots,U$, the remaining draws give a fractional matching on edges of size $C$. Combine identical edges and retain a representative ruler for each. The total weight through two distinct distances is $O(1/M)$ because realizing them fixes two distinct pairs and two signs. For each choice, fix all but one exclusive endpoint of each pair. In the coordinates after the possible outside swap there is at most one assignment, with at most two preimages before the swap. The probability is $O(1/M^2)$ before multiplication by the total mass $O(M)$. The rank is fixed and the total surviving mass $W=MS/D-O(1)$ tends to infinity.

We use [Kahn's matching theorem](https://doi.org/10.1002/%28SICI%291098-2418%28199603%298%3A2%3C149%3A%3AAID-RSA5%3E3.0.CO%3B2-Y) in the form stated by [Keevash, Theorem 5.17](https://people.maths.ox.ac.uk/keevash/papers/hyp-blowup-journal.pdf). For fixed uniformity $C$ and every $\varepsilon>0$, sufficiently small maximum weighted codegree guarantees a matching of size at least $W-\varepsilon U$ on our $U$ vertices. Here the codegree tends to zero and $W/U\to S/(ND)>0$. Thus the matching has size at least $(1-o(1))W$. Multiplying by $C$ gives $\liminf P_t(U)/U\ge C S/(ND)$. This argument supplies no finite threshold for $U$.

### Squeezing the optima

An optimal $F_n$ mixture is allowed on width $n+1$ without full-span rows. Its linear hats stay below one. Thus, for every $n$,

$$
\frac{n}{n+1}U_n\le L_{n+1}^{\ast}
\le\liminf P_t(U)/U\le\limsup P_t(U)/U\le C\inf\int p\le U_n\le1.
$$

This is the one-cell padding argument. It proves existence of the limit. The lower mixture also gave a feasible measure of objective $L_{n+1}^{\ast}$, so weak duality proves the continuous formula in §1. In particular, for $n\ge2$,

$$
(1-1/n)\rho_t\le L_n^{\ast}\le\rho_t\le U_n\le(1+1/n)\rho_t.
$$

Here the lower inequality uses $L_n^{\ast}\ge (1-1/n)U_{n-1}$. These rates concern the mathematical optima of the unrestricted grid problems. The supplied files certify individual feasible bounds and need not attain them.

## 2. Exact refinement with few child rows

**Proposition.** For every positive integer $q$, an offset mixture on width $N$ can be lifted to width $qN$ with profile $Q'(y)=Q(y/q)$ and total mass $qS$. Rational input gives rational output. In particular $L_{qN}^{\ast}\ge L_N^{\ast}$, while $U_{qN}\le U_N$ because interpolation on the coarser grid is still piecewise linear on the finer one. For a fixed prime power $q$ the lift needs only $O_q(t)$ children per parent before identical rows are combined.

**Proof.** For each row choose first digits $e_i\in\lbrace 0,\dots,q-1\rbrace$ with uniform pairwise independent marginals. For a full-span row additionally require each interior digit to be independent of the pair of outside digits before they are sorted. Replace $b_i$ by $qb_i+e_i$. On a full-span row assign the larger outside digit to the first mark and the smaller to the last. Sort and translate to start at zero. An ordinary parent produces an ordinary child, since its span is at most $q(N-1)+q-1$. A full-span parent gives a full-span child exactly when the outside digits agree. Both endpoints then remain unique, as every interior grid mark was at least one unit away from both ends. Give a digit outcome of probability $\alpha$ weight $q\alpha r_b$.

For example, independent uniform first digits always work and have rational probabilities. After the digit step the child offset rule supplies independent uniform fractional tails before any required outside sort. For a full-span parent, if the two outside digits coincide, sorting the two tails is exactly the remaining comparison of the two original outside offsets. If the digits differ, their order has already been determined and fresh unsorted tails have the correct joint law. We may label each mark through the sort, assigning fresh independent tails in that order. Ties in an ordinary child or among interior marks of a full-span child can be broken arbitrarily because the tails are exchangeable. Hence for every outside pair, interior pair or link, the induced distance distribution equals its original one dilated by $q$. Pairwise independence suffices for ordinary pairs. A link can depend on both outside digits, which explains the extra joint-independence condition. Dilation divides each density by $q$ and the new row weights restore it. This proves the claimed identity including all knots by continuity.

For $q$ a prime power label the field $\mathbf F_q$ bijectively by the digits. Choose a uniform vector in $\mathbf F_q^r$ and evaluate nonproportional nonzero linear forms on it. Any two outputs are independent and uniform. For ordinary rows take the least $r$ with $(q^r-1)/(q-1)\ge t$. For full-span rows use two independent forms for the outside digits. Take one interior form on each of $t-2$ distinct projective directions outside their two-dimensional span. This is possible as soon as

$$
\frac{q^r-q^2}{q-1}\ge t-2 .
$$

Each interior form is then independent of the outside pair. Taking the smallest such $r$ uses fewer than $q(q^2+(q-1)(t-2))$ equally likely outcomes. For $q=2$, the construction uses eight outcomes for six marks. For seven marks it uses eight for an ordinary row and sixteen for a full-span row. Individual digit relabellings preserve the required independence. For $q=1$ use the identity. For $q$ with several distinct prime factors, compose the lifts for its prime-power factors. Successive factors $a,b$ give $Q((y/b)/a)$ and mass $abS$. The linear bound on children above concerns a single fixed prime power. $\square$

### Compressing an arbitrary mixture

**Proposition.** Every nonnegative width-$N$ mixture has another mixture with the same profile and mass on at most $N+\lfloor N/2\rfloor$ of its rows. Rational weights stay rational.

**Proof.** Each row contributes a vector of $N+1$ knot loads and $\lfloor N/2\rfloor$ link coordinates, since $A_j=A_{N-j}$ and $A_0=A_N=0$. These vectors lie in a linear subspace of dimension at most $N+\lfloor N/2\rfloor$ by the nontrivial identity

$$
\sum_{j=1}^{N-1} A_j=(t-2)L_N.
$$

A full-span row contributes twice its weight to $L_N$ and twice that weight for each of its $t-2$ interior indices to the displayed sum. Other rows contribute zero to both sides. If more vectors have positive weight than the dimension, move the weights along a nonzero dependence until one first reaches zero. A sign can always be chosen to decrease some positive weight. Elimination preserves both the load and $S=\int Q/C$. The dependence and the first hitting time can be chosen rational for rational input. Repeat. $\square$

This compression is about support size. Clearing denominators can produce weights above an external file format's limit. Also, a solver may discard some parent rows before lifting, restrict candidate children or prune after lifting. Profile preservation then applies only to the actual unpruned lift, and the final JSON is checked independently.

### Bounded integer weights

For integers $N\ge2$ and $H\ge1$, some width-$N$ certificate uses at most $d=N+\lfloor N/2\rfloor$ rows and integer weights at most $H$, with coverage at least

$$
(1-1/N)\rho_t-\frac{Cd}{NH}.
$$

Compress a real optimum with $D=1$. Every weight is at most one since it contributes to at least one knot. Round each weight down to a multiple of $1/H$. The load cannot increase, since every pair kernel is nonnegative. Lost mass is at most $d/H$. If a positive row remains, the resulting peak is at most one, so coverage is at least $L_N^{\ast}-Cd/(NH)$. Multiply by $H$ to clear denominators without changing coverage. If every row vanished, the displayed bound is nonpositive and the all-zero grid row of weight one suffices. Take $N=\lceil 2/\varepsilon\rceil$ and $H=\lceil 3C/\varepsilon\rceil$ for $0<\varepsilon<1$. As $d/N\le3/2$ and $\rho_t\le1$, the two error terms are each at most $\varepsilon/2$. Thus, for fixed $t$, $O_t(\varepsilon^{-1}\log(1/\varepsilon))$ bits suffice for a lower witness within $\varepsilon$ of $\rho_t$, encoding rows as lists of marks and weights. This is an existence estimate for the mathematical problem, independent of any fixed limits on file size, span, rows or weight in a submission format. It supplies no efficient algorithm to find the optimizing support.

## 3. Sufficient conditions for second-order convergence

The following estimates are conditional. We have not proved their hypotheses for six or seven marks.

**Proposition.** Suppose an optimal measure $\mu$ in §1 has the following property. For every interior index $i$, the pushforward of $\mu$ under $x\mapsto(s,a)=(x_t,x_i)$, restricted to a strip $1-\delta<s\le1$ for some $\delta>0$, has density $f_i(s,a)$, with respect to two-dimensional Lebesgue measure. For almost every $s$ in the strip, $f_i(s,\cdot)$ extended by zero outside $[0,s]$ is $K$-Lipschitz on $\mathbb R$. Then $\rho_t-L_n^{\ast}=O_{t,K}(n^{-2})$ as $n\to\infty$. Separately, if the continuous price infimum is attained by a $C^2$ price $p$, then $U_n-\rho_t\le C\lVert p''\rVert_\infty/(12n^2)$.

**Proof.** Put $h=1/n<\delta$ and $m=t-2$. Round $n\mu$ by the common shift from §1. This produces a feasible raw $F_n$ mixture, since each expected gap count is the integral of a linear hat against $n\Lambda_\mu\le n\lambda$. Its mass is $n\rho_t/C$.

Drop full-span rows with repeated endpoints. Their total weight $\beta$ satisfies $\beta\le mKh^2$. Indeed such a row has $s\ge1-h$, and some $a$ lies in $[0,h]$ or $[s-h,s]$. On these two intervals the integrals of $f_i$ total at most $Kh^2$ since the Lipschitz zero extension gives $f_i(s,a)\le K\min(a,s-a)$ for $0\le a\le s$. Integrate over a strip of length $h$, multiply by $n$, and sum over indices.

Before dropping rows form formal link counts even at $0$ and $n$ by including both links for each interior index of every full-span row. For a fixed index, let $B_j$ be the total full-span weight for which that index rounds to $j$, for $0\le j\le n$. Thus

$$
 B_j=n\int_0^1\int_{1-rh}^1
       \int_{(j-r)h}^{(j+1-r)h} f_i(s,a)\,da\,ds\,dr.
$$

Shifting the innermost interval by $h$ gives $|B_{j+1}-B_j|\le nKh^3/2=Kh^2/2$. Counting also the reflected contribution $B_{n-j}$ and summing over indices bounds every formal link increment by $mKh^2$ in absolute value. Dropping the bad rows changes an increment by at most $2m\beta$. After removal, all knot loads are at most one by the raw capacities, with doubling only at $0,n$. Hence

$$
D\le1+(mKh^2+2m\beta)/4,\qquad
 L_n^{\ast}\ge\frac{\rho_t-C\beta/n}{1+(mKh^2+2m\beta)/4}.
$$

This proves the lower estimate. For the upper estimate restrict $p$ to the grid and linearly interpolate. The resulting price is feasible by common-shift rounding. Its integral is the composite trapezoid approximation to $\int_0^1p$. The absolute trapezoid error is at most $\lVert p''\rVert_\infty/(12n^2)$, by integrating the pointwise interpolation error $\lVert p''\rVert_\infty(x-a)(b-x)/2$ on each cell $[a,b]$. $\square$
