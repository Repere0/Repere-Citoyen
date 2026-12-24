/* LES SQUELETTES N'APPARAISSENT QU'APRÈS 400 MS (porteur, 24/12/2026, P3). Une donnée retenue : le bloc tient sa place aussitôt,
 * sans se voir ; passé 400 ms, il se voit. Mouvement normal et réduit. Usage : node apps/mobile/tests/squelettes-web.mjs http://localhost:8811 */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://localhost:8811";
const b = await chromium.launch(); let rouge = 0;
const dire = (ok, t) => { console.log(`${ok ? "ok" : "ECHEC"} ${t}`); if (!ok) { rouge++; if (process.env.GITHUB_ACTIONS) console.log(`::error title=squelettes::${t}`); } };
for (const mouvement of ["no-preference", "reduce"]) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", reducedMotion: mouvement });
  await c.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, alertes: [], mode: "sombre" }));
    /* La première image où un squelette existe, et la première où il se voit : relevées image par image, dans la page. */
    window.__sq = { pose: null, vu: null, hauteur: 0 };
    const lire = () => { const e = document.querySelector('[data-testid="squelette"]');
      if (e) { const o = Number(getComputedStyle(e).opacity), t = performance.now(); if (window.__sq.pose === null) { window.__sq.pose = t; window.__sq.hauteur = e.getBoundingClientRect().height; } if (o > 0.05 && window.__sq.vu === null) window.__sq.vu = t; }
      requestAnimationFrame(lire); };
    requestAnimationFrame(lire);
  });
  await c.route("**/data/demarches-etat.json", () => {});
  const p = await c.newPage(); await p.goto(BASE + "/demarches", { waitUntil: "domcontentloaded" });
  await p.waitForFunction(() => window.__sq.vu !== null, null, { timeout: 15000 }).catch(() => {});
  const m = await p.evaluate(() => window.__sq);
  dire(m.pose !== null && m.hauteur > 20, `${mouvement} : la place est tenue dès le départ (${Math.round(m.hauteur)} px)`);
  dire(m.vu !== null && m.vu - m.pose >= 350, `${mouvement} : visible ${m.vu === null ? "jamais" : Math.round(m.vu - m.pose) + " ms"} après, pas avant 400`);
  await c.close();
}
await b.close(); console.log(rouge ? `${rouge} échec(s)` : "zéro échec"); process.exit(rouge ? 1 : 0);
