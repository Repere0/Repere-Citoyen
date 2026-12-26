/* L'ANCIEN SITE (26/12/2026) : seules les données restent servies ; un ancien visiteur est vraiment sorti du cache (Chromium, vrai service worker). */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { reduireAncienSite, SITE_ACTUEL } from "../scripts/ancien-site.mjs";

const site = () => { const d = mkdtempSync(join(tmpdir(), "ancien-")); mkdirSync(join(d, "data/communes"), { recursive: true }); mkdirSync(join(d, "assets"));
  for (const [f, t] of [["index.html", "<h1>ancien</h1>"], ["assets/a.js", "1"], ["_headers", "/*\n  X: 1\n"], ["data/index.json", "{\"v\":1}"], ["data/communes/77.json", "[]"], ["data/evenements.json", "{}"], ["sw.js", "ancien"]]) writeFileSync(join(d, f), t); return d; };

test("les données restent à l'octet près, l'ancien site disparaît", () => {
  const d = site(); assert.deepEqual(reduireAncienSite(d), ["404.html", "_headers", "_redirects", "data", "robots.txt", "sw.js"]);
  assert.match(readFileSync(join(d, "robots.txt"), "utf8"), /Allow: \/data\//);
  for (const [f, t] of [["data/index.json", "{\"v\":1}"], ["data/communes/77.json", "[]"], ["data/evenements.json", "{}"], ["_headers", "/*\n  X: 1\n"]]) assert.equal(readFileSync(join(d, f), "utf8"), t);
  assert.throws(() => reduireAncienSite(mkdtempSync(join(tmpdir(), "vide-"))), /rien n'est réduit/);
});
test("règles : une donnée absente rend 404 avant la redirection ; aucune règle forcée, qui masquerait les données", () => {
  const d = site(); reduireAncienSite(d); const r = readFileSync(join(d, "_redirects"), "utf8").trim().split("\n");
  assert.deepEqual(r.map(l => l.split(/\s+/)), [["/data/*", "/404.html", "404"], ["/*", SITE_ACTUEL + "/:splat", "301"]]);
});
test("la chaîne réduit le site copié, après la construction et avant la publication", () => {
  const p = readFileSync(new URL("../../outils/pipeline.sh", import.meta.url), "utf8"), i = p.indexOf("cp -r mono/apps/web/dist site_engendre"), j = p.indexOf("node mono/scripts/ancien-site.mjs site_engendre");
  assert.ok(i > 0 && j > i); assert.doesNotMatch(p.slice(j, p.indexOf("\n", j)), /\|\|/, "un échec doit arrêter la chaîne");
});
test("un visiteur de l'ancien site, avec son cache, arrive sur le site actuel", async t => {
  let chromium; try { ({ chromium } = await import("playwright")); } catch { return t.skip("playwright absent"); }
  const d = site(); let reduit = false;
  const actuel = createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end("<h1>actuel</h1>"); }).listen(0); await new Promise(x => actuel.once("listening", x));
  const CIBLE = `http://127.0.0.1:${actuel.address().port}`;
  writeFileSync(join(d, "index.html"), `<h1>ancien</h1><script>navigator.serviceWorker.register("/sw.js")</script>`);
  writeFileSync(join(d, "sw.js"), `self.addEventListener("install",e=>e.waitUntil(caches.open("repere-coquille-1").then(c=>c.add("/")).then(()=>self.skipWaiting())));self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));self.addEventListener("fetch",e=>{if(e.request.mode==="navigate")e.respondWith(caches.match("/"))});`);
  /* Netlify, réduit à ces règles : un fichier présent d'abord, puis _redirects. */
  const FICHIERS = { "/sw.js": ["sw.js", "text/javascript"], "/data/index.json": ["data/index.json", "application/json"] };
  const s = createServer((q, r) => { const u = q.url.split("?")[0], f = !reduit && u === "/" ? ["index.html", "text/html"] : FICHIERS[u];
    if (f) { r.writeHead(200, { "content-type": f[1], "cache-control": "no-cache" }); return r.end(readFileSync(join(d, f[0]))); }
    if (u.startsWith("/data/")) { r.writeHead(404); return r.end(); }
    r.writeHead(301, { location: CIBLE + (u === "/finances" ? "/finances" : "/") }); r.end(); }).listen(0);
  await new Promise(x => s.once("listening", x)); const B = `http://localhost:${s.address().port}`;
  let nav; try { nav = await chromium.launch(); } catch { s.close(); actuel.close(); return t.skip("Chromium absent"); }
  try {
    const c = await nav.newContext(), p = await c.newPage();
    await p.goto(B); await p.waitForFunction(() => navigator.serviceWorker.controller);
    reduireAncienSite(d, CIBLE); reduit = true;
    await p.goto(B).catch(() => {}); await p.waitForURL(CIBLE + "/**", { timeout: 15000 });
    assert.equal(await p.locator("h1").innerText(), "actuel");
    await p.goto(B + "/finances#melun"); assert.equal(p.url(), CIBLE + "/finances#melun");
  } finally { await nav.close(); s.close(); actuel.close(); }
});
