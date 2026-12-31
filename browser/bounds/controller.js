// SPDX-License-Identifier: Apache-2.0
// Give each run its own worker. No run may reuse a partial search or an old receipt.
"use strict";
const Controller = (() => {
  let live = null, receipt = null;

  function lockDownload(locked) {
    for (const button of document.querySelectorAll("#run, button[data-save]"))
      button.disabled = locked;
  }

  function close() {
    const job = live;
    live = null;
    if (job) {
      job.worker.terminate();
      URL.revokeObjectURL(job.url);
      if (job.path !== null) lockDownload(false);
    }
  }
  function stop() {
    if (!live) return;
    if (live.path !== null) return close();
    close();
    receipt = null;
    show({phase:"stopped"});
  }
  function fail(message) {
    close();
    receipt = null;
    show({phase:"failed",message:String(message || "Worker failed").slice(0,200)});
  }
  function download(name, data) {
    const url = URL.createObjectURL(new Blob([data],{type:"application/json"}));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }

  function launch(path) {
    if (live) return;
    const before = performance.now();
    const elapsed = () => (performance.now()-before)/1000;
    if (path === null) {
      receipt = null;
      show({phase:"running",index:-1,count:"0",elapsed:0});
    }
    let url;
    try {
      if (!globalThis.Worker || !globalThis.WebAssembly || !globalThis.BigInt ||
          !globalThis.crypto?.subtle || !globalThis.DecompressionStream) {
        throw new Error("This browser lacks a required offline verification API.");
      }
      const bundle = JSON.parse(document.getElementById("bundle").textContent);
      const code = document.getElementById("kernel").textContent;
      url = URL.createObjectURL(new Blob([code],{type:"text/javascript"}));
      const worker = new Worker(url);
      const job = {worker,url,path};
      live = job;
      if (path !== null) lockDownload(true);
      let last = -1, count = 0n;
      const counts = [];
      worker.onerror = e => {
        if (live === job) fail(e.message);
      };
      worker.onmessageerror = () => {
        if (live === job) fail("Unreadable worker response");
      };
      worker.onmessage = ({data}) => {
        if (live !== job) return;
        try {
          if (data.type === "failure") return fail(data.message);
          if (path !== null) {
            if (data.type !== "file" || data.path !== path || !(data.raw instanceof Uint8Array))
              throw new Error("Unexpected download response");
            close();
            download(path.replace("/","-"),data.raw);
            return;
          }
          if (data.type === "progress") {
            const {index} = data, value = BigInt(data.count);
            if (!Number.isInteger(index) || index<0 || index>3 || index<last || index>last+1 ||
                value<0n || (index===last && value<count) ||
                (index>last && (value!==0n || (last>=0 && count===0n))))
              throw new Error("Invalid progress");
            last = index;
            count = value;
            counts[index] = count;
            show({phase:"running",index,count:String(value),elapsed:elapsed()});
            return;
          }
          if (data.type !== "done" || last !== 3 || count <= 0n ||
              data.receipt?.six?.marks !== 6 || data.receipt?.seven?.marks !== 7 ||
              data.receipt?.wasm_sha256 !== bundle.wasm.sha256)
            throw new Error("Incomplete verification");
          const {six,seven} = data.receipt;
          for (const r of [six,seven])
            if (r.floor !== r.lower.ppb || r.ceil !== r.upper.ceil_ppb)
              throw new Error("Unexpected interval");
          const all = [six.lower,six.upper,seven.lower,seven.upper];
          for (const [i,r] of all.entries()) {
            const src = bundle.certificates[i];
            if (r.path !== src.path || r.bytes !== src.bytes || String(r.rows ?? r.boxes) !== String(counts[i]))
              throw new Error("Incomplete certificate");
            for (const [field,expected] of Object.entries(src.meta)) {
              if (field === "kind") continue;
              const value = Array.isArray(r[field]) ? r[field] : String(r[field]);
              if (JSON.stringify(value) !== JSON.stringify(expected))
                throw new Error("Unexpected result for " + field);
            }
          }
          close();
          if (show({phase:"done",receipt:data.receipt,elapsed:elapsed()}))
            receipt = data.receipt;
        } catch (error) {
          fail(error.message);
        }
      };
      worker.postMessage({bundle,download:path});
    } catch (error) {
      if (url && !live) URL.revokeObjectURL(url);
      fail(error.message);
    }
  }
  // A worker cannot update a suspended page restored by browser navigation.
  window.addEventListener("pagehide",stop);
  return {
    start:()=>launch(null), stop,
    saving:()=>live !== null && live.path !== null,
    save:path=>launch(path),
    receipt:()=>{ if (receipt) download("golomb-intervals.json",JSON.stringify(receipt,null,2)+"\n"); }
  };
})();
