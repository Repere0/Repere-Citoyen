/* LE PIED DE PAGE SUR ORDINATEUR (porteur, 30/12/2026, sur capture) : onze liens serrés sur une ligne, le dernier rang
 * collé au bas de la fenêtre (caché par la barre des tâches de Windows). Sur ordinateur, trois groupes nommés
 * (« Nos engagements », « La transparence », « Informations ») et 48 px d'air sous le dernier lien.
 * Au téléphone, rien ne change : quatre liens sur une ligne (chaque ligne ajoute 48 px à des pages à leur hauteur
 * maximale, ADR 0026). Usage : node apps/mobile/tests/pied-groupes-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const [w, h] of [[1440, 900], [1280, 800], [390, 844]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })));
  const p = await ctx.newPage();
  for (const route of ["/dictionnaire", "/sources"]) {
    await p.goto(BASE + route, { waitUntil: "networkidle" });
    await p.waitForSelector('[data-testid="liens-textes"]', { timeout: 15000 }).catch(() => {});
    const m = await p.evaluate(async () => {
      const zone = [...document.querySelectorAll('[role="main"]')].pop(); zone.scrollTop = 1e7; await new Promise(r => setTimeout(r, 400));
      const l = document.querySelector('[data-testid="liens-textes"]'); if (!l) return null;
      const liens = [...l.querySelectorAll('[role="link"]')], rz = zone.getBoundingClientRect();
      return { groupes: [...l.querySelectorAll('[role="group"]')].map(g => g.getAttribute("aria-label")), liens: liens.length,
        visibles: liens.filter(a => { const r = a.getBoundingClientRect(); return r.top >= rz.top && r.bottom <= rz.bottom; }).length,
        air: Math.round(rz.bottom - Math.max(...liens.map(a => a.getBoundingClientRect().bottom))), haut: Math.round(l.getBoundingClientRect().height) };
    });
    if (!m) { ok(false, `${w} px ${route} : pied introuvable`); continue; }
    if (w === 390) ok(m.liens === 4 && m.haut <= 48 && m.groupes.length === 0, `${w} px ${route} : téléphone inchangé (${m.liens} liens, ${m.haut} px)`);
    else {
      ok(m.groupes.join("|") === "Nos engagements|La transparence|Informations", `${w} px ${route} : trois groupes nommés (${m.groupes.join(", ") || "aucun"})`);
      ok(m.liens === 11 && m.visibles === 11, `${w} px ${route} : les 11 liens visibles en bas de page (${m.visibles}/${m.liens})`);
      ok(m.air >= 48, `${w} px ${route} : au moins 48 px d'air sous le dernier lien (${m.air} px)`);
    }
  }
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "pied de page : zéro échec"); process.exit(echecs ? 1 : 0);
