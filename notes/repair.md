# Local repair of grid mixtures

We use the notation of [Sparse refinement and two finite hierarchies](refinement.md). Fix $t\ge3$ and a positive integer $n$. Thus $C=\binom{t}{2}$, $m=t-2$, $\rho_t$ is the limiting density, and $L_n^{\ast}$ and $U_n$ are the optimum lower and upper grid values. These optima allow unrestricted supports and real weights. The numerical certificates require none of the regularity hypotheses below.

## From knot constraints to interval constraints

Start from a mixture of mass $S$ feasible for the raw grid program $F_n$. Its original knot loads $\widetilde L_0,\ldots,\widetilde L_n$ are at most one, counting distances $0,n$ twice. Call a row invalid if it has full span and a repeated endpoint. Write $\beta$ for the total mass of these rows.

Discard the invalid rows. Use $L,A,Q$ for the knot loads, link loads and interval profile of the remaining rows, as in [the offset construction](refinement.md#offset-mixtures). To estimate the loss we will also use a formal link sequence $\widetilde A$ computed *before* discarding rows. For every full-span row $b$ and every interior index $1<i<t$, add $r_b$ to both $\widetilde A_{b_i}$ and $\widetilde A_{n-b_i}$, even at $0,n$ and counting both terms when they coincide. For any sequence $H_0,\ldots,H_n$ put

$$
 V(H)=\sum_{k=0}^{n-1}|H_{k+1}-H_k|.
$$

Here $A_0=A_n=0$ and $\widetilde A_0=\widetilde A_n$, so both sequences have equal values at their two ends.

**Lemma.** The remaining rows admit weights with profile at most one and total mass at least

$$
 S-\beta-\frac14\min\bigl(V(A),V(\widetilde A)\bigr).
$$

Rational input gives rational output.

**Construction.** Let $P_k$ be the maximum of the remaining profile $Q$ on $[k,k+1]$, and set $M_k=\max(1,P_k)$. Let $R_k$ consist of the remaining rows having at least one pair at grid distance $k$ or $k+1$. Replace each remaining weight by

$$
 r'_b=\frac{r_b}{\max_{k:\,b\in R_k} M_k}.
$$

Every pair meets at least one cell in this rule, including pairs at $0,n$. Only the valid rows enter the computation. For rational input the quadratic on each cell has rational coefficients, so its maximum is rational by checking the endpoints and any interior stationary point of a strictly concave quadratic.

**Proof.** Every pair kernel is nonnegative and supported on the cells incident to its knot. On cell $k$ every contributing row is divided by at least $M_k$, giving a new load at most $P_k/M_k\le1$. Also $\sum_{b\in R_k}r_b\le L_k+L_{k+1}\le2$, counting a row just once on the left. With $S'=\sum_b r'_b$, summing the fractional losses over incident cells gives

$$
 S-\beta-S'\le \sum_k (1-1/M_k)\sum_{b\in R_k}r_b
 \le 2\sum_k (M_k-1).
$$

For $H=A$ or $\widetilde A$ we claim that

$$
 Q(k+x)\le1+x(1-x)(H_{k+1}-H_k),\qquad 0\le x\le1.
$$

For $A$ this follows from the knot capacities. For $\widetilde A$ consider the formal quadratic obtained by using $\widetilde L,\widetilde A$ in place of $L,A$. Each discarded row contributes a nonnegative function to it. Indeed each formal link is assigned to a distinct index pair, either $(1,i)$ or $(i,t)$. For an interior gap its two kernels are $2x-x^2$ and $(1-x)^2$. A link at gap zero contributes $2(1-x)-x(1-x)=(1-x)(2-x)$ on the first cell. A link at gap $n$ contributes $2x+x(1-x)$ on the last cell. When $n=1$ these two contributions belong to the same cell. Each is still nonnegative. The remaining mixture then uses only the all-zero row, whose linear profile is at most one under the raw knot constraints. All pairs without a correction have nonnegative linear hats with the prescribed endpoint doubling. Thus the formal quadratic dominates $Q$, and its linear part is bounded by one. This comparison gives no ruler interpretation to an invalid row.

Consequently $M_k-1\le\max(H_{k+1}-H_k,0)/4$ for either choice. The positive increments sum to $V(H)/2$ by equality of the endpoint values. The loss bound proves the lemma. $\square$

For an optimal raw mixture the lemma gives

$$
 0\le U_n-L_n^{\ast}
 \le \frac{C}{n}\left(\beta+\frac14\min\bigl(V(A),V(\widetilde A)\bigr)\right).
$$

For any raw input with $S'>0$, the repaired mixture certifies density at least $CS'/n$. Its actual peak may be below one. A large peak on one cell imposes no penalty on rows outside $R_k$ for that cell.

## A criterion involving only one-dimensional marginals

Fix any maximizing measure $\mu$ for the [continuous packing problem](refinement.md#1-the-continuous-problem). For $1<i<t$ and $0<u\le1$, project the part of $\mu$ with $x_t\ge1-u$ onto $x_i$. Denote the resulting density by $g_{i,u}$ and put

$$
 g_u=\sum_{i=2}^{t-1}g_{i,u}.
$$

The sum of these projected measures is dominated by the full distance load, since each $x_i=x_i-x_1$ occurs as one of its distances. Hence $0\le g_u\le1$ almost everywhere. Extend the densities by zero to the real line and put $g_{i,0}=g_0=0$, since $x_t$ has no atom at one. For joint measurability in $(u,a)$, average each projected measure over the half-open dyadic cell containing $a$ and take the limsup as the cell length tends to zero. At each scale the mass of a fixed cell is a nondecreasing function of $u$. Dyadic differentiation therefore gives a jointly measurable density that agrees with the projection density for almost every $a$ at each fixed $u$. Variation bounds mean that a representative with that bound exists. Integrals are unaffected by changes on null sets.

**Proposition.** For $h=1/n$ put

$$
 \omega(h)=\frac1h\int_0^1
 \int_{\mathbb R}|g_{rh}(a+h)-g_{rh}(a)|\,da\,dr .
$$

Define $D_i(h)$ by the same formula with $g_{i,rh}$ in place of $g_{rh}$. Then

$$
 0\le \rho_t-L_n^{\ast}
 \le \frac Cn\omega(1/n)
 \le \frac Cn\sum_{i=2}^{t-1} D_i(1/n).
$$

Suppose for some $0<\alpha\le1$ and $K\ge0$ that $\operatorname{Var}_{\mathbb R}(g_u)\le K u^\alpha$ for all sufficiently small $u>0$. The density may jump at either boundary. For all sufficiently large $n$,

$$
 \rho_t-L_n^{\ast}
 \le \frac{CK}{1+\alpha}n^{-1-\alpha}.
$$

If the variation bound is given separately for each $g_{i,u}$ with a common constant $K_0$, one may take $K=mK_0$.

**Proof.** Apply the common-shift rounding of [§3](refinement.md#3-sufficient-conditions-for-second-order-convergence) to $n\mu$. The resulting raw mixture has mass $n\rho_t/C$ and obeys all knot constraints. For a uniform shift $r\in[0,1)$ the span rounds to $n$ exactly when $x_t\ge 1-rh$. On full-span rows count all interior indices rounding to $j$, including multiplicities. Their total weight before the discard is

$$
 B_j=n\int_0^1\int_{(j-r)h}^{(j+1-r)h}g_{rh}(a)\,da\,dr,
 \qquad j\in\mathbb Z.
$$

This sequence vanishes outside $0,\ldots,n$. In $V(B)$ we use the indices $0,\ldots,n$. Including the two jumps to zero gives

$$
 B_0+V(B)+B_n=\sum_{j\in\mathbb Z}|B_{j+1}-B_j|\le\omega(h).
$$

Indeed, for fixed $r$, translate each integration interval by $h$ to subtract consecutive integrals. The intervals partition the real line up to endpoints. Summing absolute differences and integrating in $r$ gives the bound.

Every invalid full-span row has at least one interior index rounding to an endpoint, so $\beta\le B_0+B_n$. The formal links satisfy $\widetilde A_j=B_j+B_{n-j}$, whence $V(\widetilde A)\le2V(B)$. The lemma now applies with loss at most

$$
 \beta+V(\widetilde A)/4
 \le B_0+B_n+V(B)/2
 \le\omega(h).
$$

Multiplying by $C/n$ proves the first upper bound. The second follows by the triangle inequality.

For an integrable function $g$ of bounded variation, $\int |g(a+h)-g(a)|\,da\le h\operatorname{Var}_{\mathbb R}(g)$. Write $a=z+jh$ with $0\le z<h$ and sum over integers $j$ before integrating over $z$. Thus $\omega(h)\le K h^\alpha\int_0^1 r^\alpha\,dr=K h^\alpha/(1+\alpha)$ under the variation hypothesis. $\square$

The condition with $\alpha=1$ holds, for instance, when for each interior $i$ the joint density of $(x_t,x_i)$ near $x_t=1$ has slices of uniformly bounded variation in $x_i$ after zero extension. Integrating the slices over a strip of width $u$ gives variation at most $K_0u$ per index when the slice bound is $K_0$. The zero-extension Lipschitz hypothesis in [§3](refinement.md#3-sufficient-conditions-for-second-order-convergence) suffices since the support of each slice lies in $[0,1]$.

## A price criterion allowing corners

**Proposition.** Suppose a minimizing continuous price $p$ exists, is absolutely continuous, and has an almost-everywhere derivative represented by a function $g$ of bounded variation. Then

$$
 0\le U_n-\rho_t\le\frac{C}{8n^2}\operatorname{Var}_{[0,1]}(g).
$$

**Proof.** Restrict $p$ to the grid. The linear interpolant is feasible by the common-shift argument. On a cell $[a,b]$ of length $h$, with midpoint $z$, the trapezoid integral minus the exact integral is $\int_a^b(x-z)g(x)\,dx$ by integration by parts. The positive and negative parts of $x-z$ have equal integrals $h^2/8$. Thus the absolute error is at most $h^2/8$ times the oscillation of the chosen bounded-variation representative on the cell, which is bounded by its variation there. Sum over the cells and multiply by $C$. $\square$

The two criteria are separate. The first allows projection densities to jump, and the second allows the price to have corners. Neither regularity assumption has been established here for $t=6$ or $t=7$.
