/* P0 DU 09/12/2026 (porteur, sur PC) : « je clique sur Mode clair, le bouton change, mais le fond reste noir ».
 * Cause : des écrans ne s'abonnaient pas au thème (Parlement, quiz) ; ils ne se redessinaient qu'au hasard d'un autre
 * changement. Ce parcours bascule le thème depuis la barre latérale, écran par écran, et vérifie que le fond du body
 * passe de #09090B à #FFFFFF ET que rien de sombre ne reste au centre de la page. Puis le retour en sombre.
 * Usage : node apps/mobile/tests/theme-bascule-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const CHEMINS = ["/", "/chez-vous", "/qui-decide", "/finances", "/scrutins", "/quiz", "/a-venir", "/outils", "/reglages", "/sources", "/dictionnaire", "/elus"];
const nav = await chromium.launch();
/* Les fonds opaques sous trois points de la zone de contenu : aucun ne doit rester sombre en clair. */
const fondsSous = page => page.evaluate(() => {
  const lum = c => { const m = c.match(/\d+(\.\d+)?/g); if (!m) return 1; const [r, g, b, a = 1] = m.map(Number); if (a === 0) return null; return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };
  const sombres = [];
  for (const [x, y] of [[600, 300], [900, 500], [1200, 700]]) {
    let e = document.elementFromPoint(x, y);
    while (e) { const b = getComputedStyle(e).backgroundColor, l = lum(b); if (l !== null && l < 0.25) sombres.push(`${x},${y} ${e.tagName} ${b}`); e = e.parentElement; }
  }
  return { body: getComputedStyle(document.body).backgroundColor, sombres };
});
for (const chemin of CHEMINS) {
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "sombre", animationsReduites: true, alertes: [] }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77284" }));
  });
  const page = await ctx.newPage();
  await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const avant = await fondsSous(page);
  verifier(avant.body === "rgb(9, 9, 11)", `${chemin} : body sombre au départ (${avant.body})`);
  /* 10/12/2026 : la bascule vit dans le menu « Options » de la barre. */
  await page.getByTestId("barre-options").click(); await page.waitForTimeout(200);
  await page.getByTestId("menu-options").getByRole("menuitem", { name: "Passer en mode clair" }).click(); await page.waitForTimeout(600);
  const apres = await fondsSous(page);
  verifier(apres.body === "rgb(255, 255, 255)", `${chemin} : body #FFFFFF après « Mode clair » (${apres.body})`);
  verifier(apres.sombres.length === 0, `${chemin} : aucune zone sombre ne reste au centre${apres.sombres.length ? " : " + apres.sombres.slice(0, 2).join(" ; ") : ""}`);
  await page.getByTestId("barre-options").click(); await page.waitForTimeout(200); await page.getByTestId("menu-options").getByRole("menuitem", { name: "Passer en mode sombre" }).click(); await page.waitForTimeout(600);
  const retour = await fondsSous(page);
  verifier(retour.body === "rgb(9, 9, 11)", `${chemin} : retour au sombre (${retour.body})`);
  await ctx.close();
}
await nav.close();
console.log(echecs ? `${echecs} échec(s)` : "bascule du thème sur ordinateur : zéro échec");
process.exit(echecs ? 1 : 0);
