/* OÙ PART LE TEMPS DE BLOCAGE en production (ticket 212, 23/12/2026) : profil du processeur, ralenti 4 fois, avec et sans
 * commune ; lecture seule. Usage : PLAYWRIGHT=<dossier> node scripts/mesure-blocage.mjs <origine> <page> <departement> <insee> [lignes] */
import { pathToFileURL } from "node:url";
const { chromium } = await import(pathToFileURL(`${process.env.PLAYWRIGHT}/node_modules/playwright/index.mjs`).href);
const [origine, u, dep, com, n] = [process.argv[2], process.argv[3], process.argv[4], process.argv[5], +(process.argv[6] || 20)];
const b = await chromium.launch({ channel: process.env.CANAL });
for (const qui of ["commune", "vide"]) {
  const c = await b.newContext({ viewport: { width: 412, height: 823 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await c.addInitScript(l => l.forEach(([k, v]) => localStorage.setItem(k, v)), qui === "commune" ? [["repere.departement", JSON.stringify({ d: dep, c: com })], ["repere.profil", JSON.stringify({ prenomRepondu: true })]] : [["repere.profil", JSON.stringify({ prenomRepondu: true })]]);
  await c.addInitScript(() => { window.mesureLt = []; new PerformanceObserver(l => { for (const e of l.getEntries()) window.mesureLt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true }); });
  const p = await c.newPage(), fichiers = [];
  p.on("response", async r => { const x = r.url().split("/data/")[1]; if (x && r.ok()) fichiers.push(`${x} ${Math.round((await r.body().catch(() => "")).length / 1024)} Ko`); }); const s = await c.newCDPSession(p); await s.send("Emulation.setCPUThrottlingRate", { rate: 4 }); await s.send("Profiler.enable"); await s.send("Profiler.setSamplingInterval", { interval: 500 }); await s.send("Profiler.start");
  await p.goto(origine + u, { waitUntil: "load" }); await p.waitForTimeout(6000);
  const { profile } = await s.send("Profiler.stop"); const lt = await p.evaluate(() => window.mesureLt);
  const t = new Map(), nodes = new Map(profile.nodes.map(x => [x.id, x])); const par = new Map(); for (const x of profile.nodes) for (const k of x.children || []) par.set(k, x.id);
  profile.samples.forEach((id, i) => t.set(id, (t.get(id) || 0) + profile.timeDeltas[i] / 1000));
  const self = new Map(), tot = new Map(); const nom = x => `${x.callFrame.functionName || "(anon)"} ${x.callFrame.url.split("/").pop().replace(/-[0-9a-f]{32}/, "")}:${x.callFrame.lineNumber}:${x.callFrame.columnNumber}`;
  for (const [id, ms] of t) { const v = new Set(); let k = id; self.set(nom(nodes.get(id)), (self.get(nom(nodes.get(id))) || 0) + ms); while (k) { const q = nom(nodes.get(k)); if (!v.has(q)) { v.add(q); tot.set(q, (tot.get(q) || 0) + ms); } k = par.get(k); } }
  const top = (m, n) => [...m].filter(([k]) => !/^\((idle|program|root)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `   ${Math.round(v)} ms ${k}`).join("\n");
  console.log(`== ${qui} ${u} ; blocage ${lt.reduce((x, [, d]) => x + Math.max(0, d - 50), 0)} ms ; longues ${JSON.stringify(lt)}\n propre\n${top(self, n)}`); console.log(" total\n" + top(tot, 40) + "\n données : " + fichiers.join(" | ")); await c.close();
}
await b.close();
