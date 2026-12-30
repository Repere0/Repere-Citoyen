/* LA DATE DE PUBLICATION ALIGNÉE SUR LE CONTENU (boucle du 30/12/2026). Au-dessus du contenu de chaque page, la ligne
 * « Publication Repère du … » était posée à 16 px du bord quelle que soit la largeur, alors que la colonne de lecture
 * commence à 48 px sur ordinateur et à 32 px sur tablette : elle débordait à gauche du titre. Elle suit maintenant la
 * marge de la page ; au téléphone, rien ne bouge (16 px des deux côtés).
 * Usage : node apps/mobile/tests/date-publication-alignee-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const largeur of [390, 800, 1280, 1920]) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const p = await ctx.newPage();
  for (const route of ["/presidentielle-2027", "/dictionnaire", "/sources"]) {
    await p.goto(BASE + route, { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
    const m = await p.evaluate(() => {
      const d = document.querySelector('[data-testid="date-publication"]');
      const t = document.querySelector('[role="heading"][aria-level="1"], h1');
      return d && t ? { date: Math.round(d.getBoundingClientRect().left), titre: Math.round(t.getBoundingClientRect().left) } : null;
    });
    ok(m && Math.abs(m.date - m.titre) <= 1, `${largeur} px ${route} : la date commence au bord du titre (${m ? `date ${m.date}, titre ${m.titre}` : "introuvable"})`);
  }
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "date de publication alignée : zéro échec"); process.exit(echecs ? 1 : 0);
