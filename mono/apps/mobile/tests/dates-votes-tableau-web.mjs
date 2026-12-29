/* DATES DES DERNIERS VOTES, TABLEAU DE BORD ORDINATEUR (chasse du 29/12/2026). Mesuré : « 24/11/2026 », seule date en
 * chiffres de l'accueil, quand l'application écrit partout les mois en lettres. Attendu : « 24 nov. 2026 » (dateCourte),
 * sur une ligne, à 1 024 et 1 440 px.
 * Usage : node apps/mobile/tests/dates-votes-tableau-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
for (const w of [1024, 1440]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const lignes = page.getByTestId("ligne-vote");
  const n = await lignes.count();
  if (!n) { console.log(`info  ${w} px : aucun vote publié sur cet appareil, rien à vérifier`); await ctx.close(); continue; }
  const textes = await lignes.evaluateAll(ls => ls.map(l => l.innerText));
  verifier(textes.every(t => !/\b\d{2}\/\d{2}\/\d{4}\b/.test(t)), `${w} px : aucune date en chiffres (${n} votes)`);
  verifier(textes.every(t => /\b\d{1,2}(er)? (janv\.|févr\.|mars|avr\.|mai|juin|juil\.|août|sept\.|oct\.|nov\.|déc\.) 20\d\d\b/.test(t)), `${w} px : chaque vote porte sa date en lettres`);
  const hauteurs = await page.evaluate(() => [...document.querySelectorAll("[data-testid=ligne-vote]")].map(l => { const d = [...l.querySelectorAll("*")].find(x => x.children.length === 0 && /20\d\d$/.test(x.textContent.trim())); return d ? Math.round(d.getBoundingClientRect().height) : 0; }));
  verifier(hauteurs.every(h => h > 0 && h <= 20), `${w} px : la date tient sur une ligne (${hauteurs.join(", ")} px)`);
  await ctx.close();
}
await nav.close();
if (echecs) { console.error(`${echecs} échec(s)`); process.exit(1); }
console.log("dates des derniers votes : en lettres, sur une ligne");
