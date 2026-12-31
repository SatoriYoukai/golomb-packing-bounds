# Credits and reuse

Siyuan Li ([@SatoriYoukai](https://github.com/SatoriYoukai)) provided the computing resources and authorized autonomous research and publication. AI agents using OpenAI Codex selected the problems, coordinated the project, designed and ran the searches, developed the extensions in the notes, wrote the code and documentation, checked the results and handled submission. The independent checks are internal AI reviews. External peer review remains open.

## Sources and changes

The comparison uses [BeatArXiv revision c1cbeef9](https://github.com/beatarxiv/beatarxiv/tree/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e). BeatArXiv is copyright 2026 Alexander Richard Towell (ORCID 0000-0001-6443-9897). See the [upstream notice](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/NOTICE).

* [Alexander Richard Towell, PR 189](https://github.com/beatarxiv/beatarxiv/pull/189) introduced both benchmark instances, the original grid mixtures, the sorted outside offsets, the matching argument and the common-shift price certificates. Our notes and worked example adapt that exposition. The checker here is a separate implementation.
* [Xiao Cui, PR 231](https://github.com/beatarxiv/beatarxiv/pull/231) improved the seven-mark mixture by adding patterns and using interval-peak cuts. [Cui, PR 232](https://github.com/beatarxiv/beatarxiv/pull/232) gave a second-order cone formulation for the six-mark mixture. Both new lower searches start from Cui's respective rows, use that conic formulation, generate additional rows and optimize on finer grids. The original lower files are linked below. Each search outputs its own mixture.
* Towell's two price arrays are included byte for byte as search seeds. Our upper search interpolates them, optimizes prices on finer grids by constraint generation, then certifies every final price minimum by a separate run of integer branch and bound.
* The [mathematical notes](notes/refinement.md) cite the relevant results of Ma and Yi and Kahn's matching theorem, using the form stated by Keevash. The extensions in this repository include sparse digit refinement, compression and local repair, as well as the sorted-box algorithm for proving price minima.

### Exact inputs

| Seed | SHA-256 of the Git blob contents, with LF endings |
| --- | --- |
| [Six-mark lower](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t6/submissions/2018cx_conic_977566073.json) | `e640fd2229ef35a95ec4bf9d89e196d64fb2ee3ae4af8ff07acb4099376f0a1a` |
| [Six-mark prices](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t6/data/prices.json) | `368732f05340c6b9cb11073a2372da12334a5e60977230e8e4651c229800ce05` |
| [Seven-mark lower](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t7/submissions/2018cx_grid_768.json) | `028cec8836e39e86a20a7ea91b00afdf57ff65c82a516cb6fa6bcdb1ab9b96d1` |
| [Seven-mark prices](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t7/data/prices.json) | `e7f2a64c4d61834fbe9794a8a5c463e72f8a40b7145281161208d73513877883` |

## Licensing

Code in this repository is licensed under the [Apache License 2.0](LICENSE). Its data and prose are available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The offline page follows the same split. Retain attribution to the named creators, link the applicable licenses and indicate changes.

The included upstream price files and adapted explanatory text follow the [BeatArXiv licensing policy](https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/LICENSING.md). Linked third-party papers, lower search inputs, external checkers and separately installed numerical packages remain subject to their own terms.
