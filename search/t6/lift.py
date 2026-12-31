"""Balanced dyadic subdivisions for grid Golomb packings."""

import itertools

import numpy as np

from refine import canonical


def lift(span, points):
    """Enumerate eight offsets per pattern, sorting the two outer offsets on full rows.

    Each pair of offset bits is independent. Each interior bit is also
    independent of the pair of outer bits, so the endpoint-to-interior
    distance marginals survive the endpoint sort.
    """
    full_span = points[:, -1] == span
    expanded = []
    for a, b, c in itertools.product((0, 1), repeat=3):
        bits = np.array([a, c, a ^ c, b ^ c, a ^ b ^ c, b])
        lifted = 2 * points + bits
        lifted[full_span, 0] = max(a, b)
        lifted[full_span, -1] = 2 * span + min(a, b)
        expanded.append(canonical(2 * span, lifted))
    return np.unique(np.vstack(expanded), axis=0)
