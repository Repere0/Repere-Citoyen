/* TOUT LIEN S'OUVRE AU CLAVIER (audit du 22/12/2026 ; WCAG 2.1.1, niveau A). Mesuré sur main : menu de l'ordinateur,
 * cartes, listes. Un élément de rôle « lien » qui n'est pas une balise <a> reçoit le focus mais ignore Entrée :
 * react-native-web laisse Entrée au navigateur pour ce rôle, qui n'en fait rien hors d'un <a>.
 * On mesure le comportement : focus, Entrée, l'écran change ; une seule fois (pas de double ouverture).
 * Et la rangée des niveaux de « Qui décide » : une liste (ul) ne contient pas de boutons (axe, critique).
 * Usage : node apps/mobile/tests/clavier-liens-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
const page = await ctx.newPage();
const ouvrir = async u => { await page.goto(BASE + u, { waitUntil: "networkidle" }); await page.waitForTimeout(1000); };
for (const nom of ["Démarches", "Qui décide", "Ma commune"]) {
  await ouvrir("/dictionnaire");
  const avant = await page.evaluate(() => history.length);
  await page.getByRole("link", { name: nom, exact: true }).first().focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(900);
  const pas = await page.evaluate(() => history.length) - avant;
  ok(!page.url().endsWith("/dictionnaire") && pas === 1, `menu, « ${nom} » : Entrée ouvre l'écran, une seule fois (${page.url().replace(BASE, "")}, ${pas} entrée(s) d'historique)`);
}
await ouvrir("/dictionnaire");
await page.getByRole("link", { name: "Démarches", exact: true }).first().focus(); await page.keyboard.press("Space"); await page.waitForTimeout(500);
ok(page.url().endsWith("/dictionnaire"), "Espace n'ouvre pas un lien (il fait défiler, comme partout sur le web)");
/* Un vrai <a> garde son comportement natif : pas de seconde ouverture par notre écouteur. */
const clics = await page.evaluate(() => new Promise(fin => { const a = document.createElement("a"); let n = 0; a.href = "#essai"; a.setAttribute("role", "link"); a.textContent = "x"; a.addEventListener("click", e => { e.preventDefault(); n++; });
  document.body.appendChild(a); a.focus(); a.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); setTimeout(() => { a.remove(); fin(n); }, 200); }));
ok(clics === 0, `une balise <a> n'est pas ouverte une seconde fois par l'écouteur (${clics})`);
await ouvrir("/qui-decide");
const mauvais = await page.evaluate(() => [...document.querySelectorAll('[role="list"]')].filter(l => l.querySelector('[role="button"]') && !l.querySelector('[role="listitem"], li')).map(l => l.getAttribute("data-testid") || "sans nom"));
ok(mauvais.length === 0, `« Qui décide » : aucune liste ne contient directement des boutons (${mauvais.join(", ") || "aucune"})`);
await nav.close();
console.log(echecs ? `clavier et liens : ${echecs} échec(s)` : "clavier et liens : zéro échec");
process.exit(echecs ? 1 : 0);
