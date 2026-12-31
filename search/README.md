# Search tools

The [six-mark](t6/README.md), [seven-mark](t7/README.md) and [price](upper/README.md) searches use separately installed numerical solvers. Those tools find candidates. The [main verifier](../README.md#check-all-four-bounds) recomputes bounds without these dependencies.

## Repair a raw grid mixture

The optional [repair.py](repair.py) implements the local construction in [the repair lemma](../notes/repair.md). It needs only Python 3.10 or later. A raw input uses the lower JSON schema, with one exception. A row spanning the whole grid may repeat an endpoint. The repair drops such rows. Give it a fresh output filename.

~~~sh
python -I -B search/repair.py search/example.json repaired.json --limit 27090
python -I -B check.py repaired.json
~~~

First normalize all weights by the maximum original knot load, counting distances zero and full span twice. Drop invalid rows. For each remaining row compute the largest interval peak over all cells incident to any of its pair distances. Divide that row's weight by the larger of this peak and one. Each cell now has load at most one. The script multiplies by the chosen limit $H$ and rounds each weight down. This rounding can lose at most $1/H$ of normalized mass per row. All steps through verification use exact arithmetic.

The [example](example.json) has two six-mark rows. The first row has weight 100 and the second has weight 1. The knot maximum is 630, but the actual maximum is 645 at $17/10$. Global scaling gives coverage $101/172$. The second row contributes only to the first cell, so its normalization can use 630. The first row must use 645. Choosing $H=27090$ makes both rescaled weights integral, giving 4200 and 43. The new bound is $4243/7224$, strictly higher.

A repair may have no positive output if all rows are discarded or all weights round to zero. The program reports those cases and checks both the interval bound and the loss estimate before writing a file. The repair is an example of the mathematical technique.
