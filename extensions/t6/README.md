# Reproducing the 38,796-pattern six-mark bound

The integer witness in [6912.json](6912.json) certifies coverage at least **845433245772938555482141/864831744008950462956928**, whose floor in parts per billion is **977569627**. Its 38,796 rows and 2,353,012 bytes exceed the BeatArXiv limits of 8,192 rows and one MiB. The finite-mixture lower bound applies at this size. [Exact audit](6912-audit.json)

## Check the saved witness

From the root of this repository, obtain the version of the public benchmark used for the calculation. The check uses only the Python standard library. It validates each row with the upstream parser in batches and passes all rows together to the upstream exact coverage calculation. This evaluates the unrestricted mathematical certificate.

```sh
git clone -c core.autocrlf=false https://github.com/beatarxiv/beatarxiv upstream
git -C upstream checkout c1cbeef96cafa7d02f9193cd6c6af884e6ba817e
export BEATARXIV_ROOT="$(cd upstream && pwd)"
export PYTHONPATH="$PWD/search/t6"
EXT="$PWD/extensions/t6"
python "$EXT/reproduce_6912.py" check "$EXT/6912.json"
```

The SHA-256 of the integer witness is `4d3064c9691a5d36dba59a9c8290d7101da39bce37e44cff8dcc334ed88574c8`.

## Generate the witness

The original run used two environments. The span-1152 runs used Windows x86-64, Python 3.10.11, NumPy 2.2.6, SciPy 1.15.2 and Clarabel 0.11.1. The span-3456 and span-6912 runs used Google Colab CPU, Linux x86-64, Python 3.13.18, NumPy 2.4.6, SciPy 1.16.3 and Clarabel 0.11.1. The project search module sets single-thread environment variables before loading the solver. The commands below use Bash path syntax. Run each stage in a fresh working directory, preserving the indicated inputs when transferring between machines.

First refine [Xiao Cui’s public span-1152 witness](https://github.com/beatarxiv/beatarxiv/pull/232), which builds on Alexander Richard Towell’s construction. Set the variables above on the Windows machine, then run these commands with its reference Python.

```sh
mkdir run-t6-1152 && cd run-t6-1152
cp "$BEATARXIV_ROOT/papers/golomb-ruler-packing-density-t6/submissions/2018cx_conic_977566073.json" seed.json
python "$PYTHONPATH/refine.py" --src seed.json --name trial --iters 2 --batch 420 --retain 2200
python "$PYTHONPATH/refine.py" --src trial.json --name gain --iters 5 --batch 480 --retain 2300
```

Both calls initialize RNG seed 731. Carry `gain.json` to an empty Linux working directory, set the same variables to paths in the Linux checkout, then run the following commands.

```sh
python "$EXT/reproduce_6912.py" ternary gain.json sixfold-seed.json
python "$EXT/reproduce_6912.py" solve sixfold-seed.json curated-broad.npz
python "$EXT/reproduce_6912.py" freeze curated-broad.npz 6912.json
python "$EXT/reproduce_6912.py" check 6912.json
```

The ternary stage selects the 1,500 heaviest patterns and triples their coordinates. For all 27 triples of residues modulo 3 it applies the six offsets `(a,c,a+c,b+c,a+b+c,b)`. For a full-span row it sorts the two end offsets in descending order. Canonicalization leaves 40,414 candidate rows. The first cone fit retains the 5,700 heaviest rows. After each of the next two fits, stratified pricing adds up to 1,100 candidates using seed 420. The fourth fit, at zero-based iteration 3, produced the saved 6,784-row input to the next stage.

To see what the ternary step preserves, give each of the 27 children of a selected parent of weight $w$ the weight $3w/27$, summing weights when rows coincide after translation or reflection. The six linear forms are pairwise nonproportional over $\mathbb F_3$. Each interior form has coefficient one on $c$, so it is uniform even after fixing the two outside digits $a,b$. This preserves an interior-to-outside distance when the two outside digits must be sorted. Equal outside digits leave their fractional tails to be sorted by the child rule. Thus the selected parents' load $Q$ becomes $Q(y/3)$ on the finer grid. The binary step has the same argument over $\mathbb F_2$, with eight children of weight $2w/8$ before combining duplicates. [Refinement proof](../../notes/refinement.md#2-exact-refinement-with-few-child-rows)

The code uses these children as candidate columns. Selecting parents, dropping children, adding new columns, fitting new weights and rounding can all change the load. The saved mixture has its own exact peak.

The final stage selects the 4,850 heaviest rows in that checkpoint, applies the eight offsets from the project’s binary subdivision and fits one cone program on all 38,796 distinct rows. The archive stores the sorted coordinates and fitted weights. The freeze command computes `round(float(w) * 10**16)` with Python’s built-in rounding, keeps positive results in archive order and writes compact JSON followed by LF.

## Reference fingerprints and replay evidence

| Artifact | SHA-256 of the original file |
| --- | --- |
| Public input (Git blob, LF) | `e640fd2229ef35a95ec4bf9d89e196d64fb2ee3ae4af8ff07acb4099376f0a1a` |
| gain.json (Windows CRLF) | `137c5b5042cd454a990b230a556ebe544ffe5d23f0a54dc9735a2e2af35bac7b` |
| sixfold-seed.json (Linux LF) | `1fc0f79b4de5e69de23a44d38d03af6f397948f7007ab62980dad0be793f6136` |
| curated-broad.npz | `b83b43ac7432a653b2499a2e3944d51e6024568197c8aa41a69f3eb4f4ada70a` |

A separate Windows run reproduced the gain witness byte for byte. The original Linux ternary log recorded 977569083.4999229 ppb after rounding at iteration 3, matching the archived intermediate witness’s exact fraction 351924870066704075/360000000006886296. Two original Linux runs from this same checkpoint, using different drivers, reported 33 solver iterations and the same floating objective of 977569627.4314135 ppb after about seven minutes each. A fresh Linux replay with the released script, starting at the byte-matched gain.json, reproduced the span-3456 JSON, the complete span-6912 NPZ archive and the frozen integer JSON byte for byte. Together with the Windows replay to gain.json, this checks the search chain in stages. The combined exact evaluation reproduced the displayed fraction. Solver builds and platforms can change fitted weights or selected columns.

The integer certificate and code follow the licensing and credits in the [main repository](../../README.md) and the [six-mark search notes](../../search/t6/README.md).
