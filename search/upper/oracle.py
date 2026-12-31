# SPDX-License-Identifier: Apache-2.0
"""Python bridge for exact separation on a bounded price grid."""

import os, ctypes as ct, time, json, hashlib
from pathlib import Path
import numpy as np

base = Path(__file__).resolve().parent
fmt = ".dll" if os.name == "nt" else "_native.so"
lib = ct.CDLL(str(base / ("oracle" + fmt)))
ip = np.ctypeslib.ndpointer(dtype=np.int32, flags="C_CONTIGUOUS")
lp = np.ctypeslib.ndpointer(dtype=np.int64, flags="C_CONTIGUOUS")
lib.find_min.argtypes = [
    ct.c_int,
    ct.c_int,
    lp,
    ct.c_int64,
    ct.c_int,
    ip,
    lp,
    lp,
    ip,
    ct.c_int,
]
lib.find_min.restype = ct.c_int64


def minimum(t, prices, cut=-1, maxout=5000, arg=None, rev=True, verbose=False):
    n = len(prices) - 1
    p = np.ascontiguousarray(prices, dtype=np.int64)
    if (
        t not in (6, 7)
        or not 1 <= n <= 4096
        or p.shape != (n + 1,)
        or not 0 <= maxout <= 10**7
    ):
        raise ValueError("invalid dimensions")
    if min(p) < 0 or max(p) > (2**63 - 1) // (128 * (n + 1)):
        raise ValueError("unsafe prices")
    arg = (
        np.zeros(t, dtype=np.int32)
        if arg is None
        else np.ascontiguousarray(arg, dtype=np.int32)
    )
    if arg.shape != (t,):
        raise ValueError("invalid initial point")
    rows = np.empty((maxout, t), dtype=np.int32)
    costs = np.empty(maxout, dtype=np.int64)
    stats = np.zeros(48, dtype=np.int64)
    wall = time.perf_counter()
    b = lib.find_min(t, n, p, cut, maxout, rows, costs, stats, arg, int(rev))
    if b < 0:
        raise ValueError("invalid input to minimum program")
    h = stats[2]
    s = stats[1]
    if verbose:
        print(
            f"  {t=}, {n=}, {b=}, {stats[0]} below, {arg=}, {time.perf_counter() - wall:.4f}s",
            flush=True,
        )
        print(
            "  nodes",
            stats[4 : h + 5].tolist(),
            "branches",
            stats[26 : h + 27].tolist(),
            flush=True,
        )
    return b, arg, rows[:s], costs[:s], stats


def sample(t):
    path = base / f"prices{t}.json"
    expected = {
        6: "368732f05340c6b9cb11073a2372da12334a5e60977230e8e4651c229800ce05",
        7: "e7f2a64c4d61834fbe9794a8a5c463e72f8a40b7145281161208d73513877883",
    }
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != expected[t]:
        raise ValueError("seed hash mismatch")
    return np.array(json.loads(raw)["prices"], dtype=np.int64)
