// SPDX-License-Identifier: Apache-2.0
// One isolated worker handles one run or one exact-byte certificate download.
// The assembled worker begins with a strict-mode directive.
const files = ["t6/6912.json", "upper/t6-4096.json", "t7/12288.json", "upper/t7-4096.json"];
// Lock this verifier to its audited inputs. Authenticating the page itself is
// separate: review the source and rebuild from a trusted checkout.
const pins = [
  "4d3064c9691a5d36dba59a9c8290d7101da39bce37e44cff8dcc334ed88574c8",
  "b972661272ae3edb31b1875f58e43782c41e9d2c32ff103ed65aad1c0e1325fb",
  "ed4f3a751aa72e596da9241d9422c05d85ca2a79b3b0bd2f13b07e20936a5ccf",
  "98fbdb3c701c20711052cb8f2d52c5f9d6f4673e5f0fba7129b2645bea815436"
];
const wasmPin = "41460df52c14940a7f4ab1588f98823981637b798ed5e022aa8a8ef065c57be4";
const requireProof = (ok, reason) => { if (!ok) throw new Error(reason); };
const strings = x => JSON.parse(JSON.stringify(x, (_,v) => typeof v === "bigint" ? String(v) : v));

function decode64(text) {
  requireProof(typeof text === "string" && text.length <= 12*1024*1024, "Invalid payload");
  const input = atob(text);
  const bytes = new Uint8Array(input.length);
  for (let i=0;i<input.length;++i) bytes[i] = input.charCodeAt(i);
  return bytes;
}

async function checkDigest(bytes, expected) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const hex = Array.from(digest, x => x.toString(16).padStart(2,"0")).join("");
  requireProof(hex === expected, "SHA-256 mismatch");
  return hex;
}

// Bound the allocation even if compressed data becomes corrupt.
async function restore(c, index) {
  requireProof(c.path === files[index] && Number.isSafeInteger(c.bytes) &&
               c.bytes > 0 && c.bytes <= 8*1024*1024, "File metadata mismatch");
  const compressed = new Blob([decode64(c.body)]).stream();
  const reader = compressed.pipeThrough(new DecompressionStream("gzip")).getReader();
  const raw = new Uint8Array(c.bytes);
  let offset = 0;
  for (;;) {
    const {done,value} = await reader.read();
    if (done) break;
    requireProof(offset + value.length <= c.bytes, "Oversized certificate");
    raw.set(value, offset);
    offset += value.length;
  }
  requireProof(offset === c.bytes, "Truncated certificate");
  const sha256 = await checkDigest(raw, pins[index]);
  requireProof(sha256 === c.meta.sha256, "Certificate hash mismatch");
  return {raw,sha256};
}

function compareEntry(result, meta, index) {
  const price = index % 2 === 1;
  const kind = price ? "upper" : "lower";
  requireProof(meta.kind === kind && result.marks === (index < 2 ? 6 : 7) &&
               (price ? result.grid === 4096 : result.span === (index === 0 ? 6912 : 12288)), "Wrong target");
  const keys = ["marks","coverage","sha256",...(price ?
    ["grid","minimum","all_patterns","floor_ppb","ceil_ppb"] :
    ["bytes","span","rows","unique_rows","total_weight","peak","peak_locations","max_knot","ppb"])];
  for (const key of keys) {
    const actual = result[key], expected = meta[key];
    const agrees = key === "peak_locations"
      ? Array.isArray(actual) && Array.isArray(expected) && JSON.stringify(actual) === JSON.stringify(expected)
      : typeof expected === "string" && actual != null && !Array.isArray(actual) && String(actual) === expected;
    requireProof(agrees, "Manifest mismatch in " + key);
  }
  requireProof(Object.keys(meta).length === keys.length + 1, "Unexpected manifest fields");
}

function interval(low, high) {
  function ratio(s) {
    requireProof(typeof s === "string" && /^[1-9]\d*(?:\/[1-9]\d*)?$/.test(s), "Invalid coverage");
    const [n,m=1n] = s.split("/").map(BigInt);
    return [n,m];
  }
  const [a,b] = ratio(low.coverage);
  const [c,d] = ratio(high.coverage);
  const gap = b*c - a*d;
  requireProof(low.marks === high.marks && c<=d && gap>=0n, "Invalid interval");
  const ceil = (n,m) => (n+m-1n)/m;
  function up(n, m, places) {
    const s = String(ceil(n*10n**BigInt(places),m)).padStart(places+1,"0");
    return s.slice(0,-places)+"."+s.slice(-places);
  }
  // Round only after rational subtraction/division, never from displayed endpoints.
  const floor = String(a*1000000000n/b), top = String(ceil(c*1000000000n,d));
  requireProof(floor === String(low.ppb) && top === String(high.ceil_ppb), "Rounding mismatch");
  return {marks:low.marks, lower:low, upper:high, floor, ceil:top,
          width_ppb:up(gap*1000000000n,b*d,3), relative_ppm:up(gap*1000000n,a*d,6)};
}

async function verifyBundle(bundle, download) {
  const {certificates,wasm} = bundle;
  requireProof(Array.isArray(certificates) && certificates.length === 4, "Four certificates required");
  if (download != null) {
    const i = files.indexOf(download);
    requireProof(i >= 0, "Unknown file");
    const {raw} = await restore(certificates[i],i);
    postMessage({type:"file",path:download,raw}, [raw.buffer]);
    return;
  }
  const program = decode64(wasm.body);
  const wasm_sha256 = await checkDigest(program, wasmPin);
  requireProof(wasm_sha256 === wasm.sha256, "WebAssembly hash mismatch");
  const results = [];
  for (const [i,entry] of certificates.entries()) {
    const price = i % 2 === 1;
    const report = count => postMessage({type:"progress",index:i,count:String(count)});
    report(0);
    const {raw:bytes,sha256} = await restore(entry,i);
    const text = new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes);
    const result = price
      ? await upper(text,program,blocks => report(blocks*1048576))
      : lower(text,report);
    result.path = entry.path;
    result.bytes = bytes.length;
    result.sha256 = sha256;
    compareEntry(result,entry.meta,i);
    report(price ? result.boxes : result.rows);
    results.push(result);
  }
  const receipt = strings({six:interval(results[0],results[1]), seven:interval(results[2],results[3]),
                           wasm_sha256});
  postMessage({type:"done",receipt});
}

self.onmessage = ({data}) => {
  verifyBundle(data.bundle,data.download).catch(error => {
    postMessage({type:"failure",message:String(error.message || error).slice(0,180)});
  });
};
