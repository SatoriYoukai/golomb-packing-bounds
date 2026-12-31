# SPDX-License-Identifier: Apache-2.0
"""Compare exact fractions in the checked manifest to the pinned BeatArXiv bounds."""

import json
from fractions import Fraction
from math import ceil, floor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# See ../NOTICE.md for provenance and hashes. The upper fractions come from
# the original integer price vectors, also checked in tests/test_bounds.py.
PINNED = {
    6: (
        Fraction(18769268603075209, 19200000000000000),
        Fraction(625645900737215, 639999999999936),
    ),
    7: (
        Fraction(1097464166506494768576231, 1171554869306823490623776),
        Fraction(84311472391769, 90000000000009),
    ),
}
PPB = 10**9


def decimal(q, digits, rounding):
    """Display q to the requested number of places with directed rounding."""
    base = 10**digits
    whole, fraction = divmod(rounding(q * base), base)
    return f"{whole}.{fraction:0{digits}d}"


def compare(manifest, t):
    lo = Fraction(manifest[f"certificates/t{t}/lower.json"]["coverage"])
    hi = Fraction(manifest[f"certificates/t{t}/upper.json"]["coverage"])
    old_lo, old_hi = PINNED[t]
    if not (0 < old_lo < lo <= hi < old_hi < 1):
        raise ValueError(f"bounds are out of order for t={t}")
    return {
        "marks": t,
        "pinned_lower": str(old_lo),
        "pinned_upper": str(old_hi),
        "lower": str(lo),
        "upper": str(hi),
        "outward_interval_ppb": [floor(lo * PPB), ceil(hi * PPB)],
        "lower_score_increase": floor(lo * PPB) - floor(old_lo * PPB),
        "pinned_width_ppb": str((old_hi - old_lo) * PPB),
        "width_ppb": str((hi - lo) * PPB),
        "width_ppb_at_most": decimal((hi - lo) * PPB, 3, ceil),
        "relative_width_ppm_at_most": decimal((hi / lo - 1) * 10**6, 6, ceil),
        "percent_of_gap_closed_at_least": decimal(
            100 * (1 - (hi - lo) / (old_hi - old_lo)), 2, floor
        ),
    }


if __name__ == "__main__":
    manifest = json.loads((ROOT / "manifest.json").read_bytes())
    print(json.dumps([compare(manifest, t) for t in (6, 7)], indent=2))
