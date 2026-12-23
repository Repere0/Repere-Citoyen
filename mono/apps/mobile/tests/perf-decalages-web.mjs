/* RIEN NE BOUGE SOUS LE DOIGT (ticket 212, 23/12/2026). Mesuré sur connexion lente, commune choisie : l'accueil se décalait de
 * 0,197 (la carte de la commune, puis « Vos élus », arrivaient au-dessus du reste) et « Ma commune » de 0,075 (« Cette
 * semaine »). Les places sont réservées tant que la donnée n'est pas lue. Les données sont retardées ici, une par une.
 * Usage : node apps/mobile/tests/perf-decalages-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const [chemin, plafond, attendu] of [["/", 0.05, "elus-accueil"], ["/chez-vous", 0.03, "bandeau-semaine"]]) {
  const ctx = await nav.newContext({ viewport: { width: 412, height: 823 }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await ctx.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair" }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
    window.__decalages = [];
    new PerformanceObserver(l => { for (const e of l.getEntries()) window.__decalages.push({ v: e.value, qui: e.sources.map(s => { let n = s.node; while (n && !(n.dataset && n.dataset.testid)) n = n.parentElement; return n ? n.dataset.testid : "?"; }) }); })
      .observe({ type: "layout-shift", buffered: true });
  });
  let rang = 0;
  await ctx.route("**/data/**", async r => { await new Promise(f => setTimeout(f, 500 + 150 * (rang++ % 6))); await r.continue().catch(() => {}); });
  const page = await ctx.newPage();
  await page.goto(BASE + chemin, { waitUntil: "load" });
  const la = await page.getByTestId(attendu).waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
  await page.waitForTimeout(1500);
  const d = await page.evaluate(() => window.__decalages);
  const total = d.reduce((s, x) => s + x.v, 0), pire = [...d].sort((a, b) => b.v - a.v)[0];
  ok(la, `${chemin} : « ${attendu} » est arrivé (le contrôle n'est pas vide)`);
  ok(total <= plafond, `${chemin} : décalage cumulé ${total.toFixed(3)} (${plafond} au plus)${pire && total > plafond ? ` ; le pire, ${pire.v.toFixed(3)} : ${[...new Set(pire.qui)].join(", ")}` : ""}`);
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("décalages : zéro échec");
