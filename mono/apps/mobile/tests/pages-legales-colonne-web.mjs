/* CONFIDENTIALITÉ ET MENTIONS LÉGALES : UNE COLONNE DE LECTURE SUR ORDINATEUR (boucle du 30/12/2026). À 1 280 px, le texte
 * courait sur toute la largeur (lignes de 1 200 px, près de 190 signes) : illisible pour un texte juridique. La colonne
 * est limitée à 880 px et centrée, comme la liste des élus (#385). Au téléphone, rien ne bouge (titre à 16 px, même largeur).
 * Usage : node apps/mobile/tests/pages-legales-colonne-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const largeur of [390, 1280]) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })));
  const p = await ctx.newPage();
  for (const route of ["/confidentialite", "/mentions-legales"]) {
    await p.goto(BASE + route, { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
    const m = await p.evaluate(() => {
      const t = document.querySelector('[role="heading"][aria-level="1"], h1');
      /* Le conteneur du contenu : le premier enfant de la zone qui défile (role="main"). */
      const contenu = document.querySelector('[role="main"]')?.firstElementChild;
      return t && contenu ? { gauche: Math.round(t.getBoundingClientRect().left), large: Math.round(contenu.getBoundingClientRect().width) } : null;
    });
    if (largeur === 390) ok(m && m.gauche === 16 && m.large <= 390, `390 px ${route} : inchangé (titre à ${m?.gauche} px, contenu ${m?.large} px)`);
    else ok(m && m.large <= 880 && m.gauche >= 200, `1 280 px ${route} : colonne de 880 px au plus, centrée (titre à ${m?.gauche} px, contenu ${m?.large} px)`);
  }
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "pages légales en colonne : zéro échec"); process.exit(echecs ? 1 : 0);
