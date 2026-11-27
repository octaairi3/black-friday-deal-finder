// Screenshot DealSleuth via CDP: navigates to the GitHub Pages URL of the
// entry, sets an exact viewport, waits for the board to render, saves a
// JPEG per shot in shots.json. Shots may carry a `setup` snippet run in the
// page first (e.g. picking a filter so the shot shows the filters working).
//
// Usage:
//   node shot.mjs <pages-base-url> <out-dir>
// Chrome must run headless with remote debugging on port 9454 behind the
// local CONNECT relay (see ~/workspace/makefun/bin/relay-proxy.mjs):
//   /opt/meta-chromium/chrome --headless=new --remote-debugging-port=9454 \
//     --proxy-server=http://127.0.0.1:3129 --ignore-certificate-errors \
//     --hatch-webgl-allowed-domains-file=/tmp/webgl-domains.txt \
//     --hatch-webgl-allowed-domains-sha256=<sha> about:blank

import { readFileSync, writeFileSync } from "node:fs";

const PORT = 9454;
const BASE = process.argv[2];
const OUT = process.argv[3] || "shots";
if (!BASE) {
  console.error("usage: node shot.mjs <pages-base-url> <out-dir>");
  process.exit(2);
}
const SHOTS = JSON.parse(readFileSync(new URL("shots.json", import.meta.url), "utf8"));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const version = await (await fetch(`http://localhost:${PORT}/json/version`)).json();
const browserWs = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((r) => {
  browserWs.onopen = r;
});
let bid = 0;
const bpending = new Map();
browserWs.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && bpending.has(m.id)) {
    bpending.get(m.id)(m);
    bpending.delete(m.id);
  }
};
const bsend = (method, params = {}) =>
  new Promise((res, rej) => {
    const i = ++bid;
    bpending.set(i, res);
    browserWs.send(JSON.stringify({ id: i, method, params }));
    setTimeout(() => {
      if (bpending.has(i)) {
        bpending.delete(i);
        rej(new Error("timeout " + method));
      }
    }, 20000);
  });

const created = await bsend("Target.createTarget", { url: "about:blank" });
const targetId = created.result.targetId;
const ws = new WebSocket(`ws://localhost:${PORT}/devtools/page/${targetId}`);
await new Promise((r) => {
  ws.onopen = r;
});
let id = 0;
const pending = new Map();
const errors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
  if (m.method === "Runtime.exceptionThrown")
    errors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 200));
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error")
    errors.push(m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 200));
  if (m.method === "Network.loadingFailed") errors.push("netfail: " + (m.params.errorText || ""));
  if (m.method === "Network.responseReceived" && m.params.response.status >= 400)
    errors.push(`http ${m.params.response.status} ${m.params.response.url.slice(0, 120)}`);
};
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params }));
    setTimeout(() => {
      if (pending.has(i)) {
        pending.delete(i);
        rej(new Error("timeout " + method));
      }
    }, 25000);
  });
const ev = async (e) => {
  try {
    const r = await send("Runtime.evaluate", { expression: e, returnByValue: true });
    return r.result?.result?.value;
  } catch {
    return undefined;
  }
};
await send("Runtime.enable");
await send("Page.enable");
await send("Network.enable");

async function waitFor(fn, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const v = await fn();
      if (v) return v;
    } catch {
      /* retry */
    }
    await sleep(500);
  }
  throw new Error("timed out waiting for " + label);
}

for (const s of SHOTS) {
  await send("Emulation.setDeviceMetricsOverride", {
    width: s.viewport.width,
    height: s.viewport.height,
    deviceScaleFactor: 1,
    mobile: s.viewport.width < 500,
  });
  await send("Page.navigate", { url: BASE + s.path });
  await waitFor(() => ev(`document.readyState === 'complete' ? 'ok' : ''`), 30000, "page load");
  // A same-URL navigation (hash-only change) does not reload the document,
  // so a previous shot's filter state would leak into this one. Force a
  // fresh load so every shot starts from the board's default state.
  await send("Page.reload", { ignoreCache: true });
  await waitFor(() => ev(`document.readyState === 'complete' ? 'ok' : ''`), 30000, "page reload");
  await waitFor(() => ev(`document.querySelectorAll('.card, .detail').length > 0 ? 'ok' : ''`), 30000, "deal cards");
  await sleep(1200);
  if (s.setup) {
    await ev(s.setup);
    await sleep(900);
  }
  const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 82 });
  const buf = Buffer.from(shot.result.data, "base64");
  writeFileSync(`${OUT}/${s.file}`, buf);
  const count = await ev(`document.querySelector('#count')?.textContent || ''`);
  console.log(`${s.file} (${s.viewport.width}x${s.viewport.height}): ${buf.length} bytes — ${count}`);
}
console.log("console/network errors:", errors.length ? errors.join(" | ") : "none");
ws.close();
browserWs.close();
process.exit(0);
