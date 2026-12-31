# Repeating the numerical searches

In a second calculation from the four [pinned inputs](../NOTICE.md#exact-inputs), all four final files in the [main manifest](../manifest.json) matched the original bytes. This was a staged replay in the stated environments. Optimizer builds, hardware, tied-column ordering and numerical tolerances can affect the outcome elsewhere. Each bound rests on exact verification of its final integers.

## Lower mixtures

* [Six marks](../search/t6/README.md). Replay from Cui’s seed in the original Windows environment gave the same span-1152 output. On Linux, the dyadic lifts reproduced the intermediate 977569390 ppb file and the later 977569404 ppb file. The latter took 1398.0 seconds to reach from the reproduced span-2304 input. Its SHA-256 was `dd8e4337d44d810deb5b39c5cda4b39754cb2caed2b293b715211cd9fd0c4bd4`. Repeating the three paired-exchange steps from those bytes took 339.6 seconds to the final 977569412 ppb file.
* [Seven marks](../search/t7/README.md). The Linux replay from Cui’s seed reproduced all five stages through span 3072 after normalizing historical line endings to LF. The recomputed span-6144 reference array of 48009 rows, its weights and both dual price arrays were byte-identical. This stage was shared between the span-7936 and span-8128 computations, which then ran separate assignments and linear programs. Both final files matched. The span-8128 final solve again returned `AlmostSolved`, and exact evaluation gave 936781888 ppb.

## Integer prices

[Replay commands](../search/upper/README.md) start at the two price arrays of Alexander Richard Towell. Each search used a single numerical thread. The numbers below are wall times in seconds per stage from the repeat computation. System load varied.

| Marks | Grids | Replay seconds per stage |
| ---: | --- | --- |
| 6 | 720, 1152, 1456, 2048, 2560 | 45.83, 443.57, 273.72, 539.75, 668.90 |
| 7 | 432, 768, 1280, 1536, 2560 | 14.52, 107.60, 553.24, 215.26, 1266.52 |

The final stages resumed at 2048 for six marks and 1536 for seven marks. Both SHA-256 digests matched the manifest. The alternate 2048-grid seven-mark step, used for [finer prices](../extensions/upper/README.md), also reproduced its reference hash.

These replays and reviews were conducted by the project’s AI agents. See the [project notice](../NOTICE.md) for roles and attributions.
