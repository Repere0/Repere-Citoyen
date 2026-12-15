/* LE NOM DES ONGLETS, TEL QU'UN LECTEUR D'ÉCRAN LE CALCULE (audit V4, R9, 15/12/2026).
 * Mesuré : chaque onglet commençait par deux caractères de la police d'icônes (U+F473, U+F1C7…), avant le libellé.
 * Propriété : le nom accessible de chaque onglet (arbre d'accessibilité de Chromium) ne contient aucun caractère
 * d'usage privé (U+E000 à U+F8FF) et commence par une lettre. Téléphone 390, tablette 820.
 * Usage : node apps/mobile/tests/onglets-noms-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [W, H] of [[390, 844], [820, 1180]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, serviceWorkers: "block" });
  await ctx.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Léa", prenomRepondu: true, mode: "sombre", animationsReduites: true, alertes: [] }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
  });
  const page = await ctx.newPage();
  await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2000);
  const arbre = await page.locator('[role="tablist"]').ariaSnapshot();
  const noms = [...arbre.matchAll(/- tab "([^"]*)"/g)].map(m => m[1]);
  verifier(noms.length === 5, `${W} px : cinq onglets lus (${noms.length})`);
  for (const n of noms) verifier(!/[-]/.test(n) && /^\p{L}/u.test(n),
    `${W} px : onglet « ${n.replace(/[-]/g, c => "U+" + c.charCodeAt(0).toString(16).toUpperCase())} » sans glyphe d'icône`);
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("noms des onglets : zéro échec");
