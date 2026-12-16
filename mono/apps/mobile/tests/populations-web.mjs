/* DEUX POPULATIONS SUR UN MÊME ÉCRAN (audit V4, R3, 15/12/2026) — garde à l'écran, téléphone ET ordinateur.
 * Propriété : là où la commune montre son montant par habitant de l'OFGL, la population qui a servi au calcul est
 * écrite en clair à l'écran. Contrôle indépendant : la population attendue est relue dans le fichier servi
 * (/data/departments/77.json, premier nombre du dernier exercice), pas dans le code de l'application.
 * Usage : node apps/mobile/tests/populations-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const dep = await (await fetch(BASE + "/data/departments/77.json")).json();
const comptes = dep.communes["77288"].comptes;
const an = Object.keys(comptes).filter(a => /^\d{4}$/.test(a)).sort().pop();
const attendu = comptes[an][0].toLocaleString("fr-FR").replace(/[  ]/g, " ");
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [nom, W, H, mobile, route] of [["téléphone, Commune", 390, 844, true, "/chez-vous"], ["téléphone, Finances", 390, 844, true, "/finances"],
  ["ordinateur, Commune", 1440, 900, false, "/chez-vous"], ["ordinateur, Finances", 1440, 900, false, "/finances"]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: mobile, hasTouch: mobile, serviceWorkers: "block" });
  await ctx.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Léa", prenomRepondu: true, mode: "sombre", animationsReduites: true, alertes: [] }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
  });
  const page = await ctx.newPage();
  await page.goto(BASE + route, { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  /* 16/12/2026 (porteur, chantier 4.1) : sur le téléphone, la ligne population et sources de la commune se déplie sous
     « Données et sources de Melun ». Le test fait le geste du lecteur ; la population reste à l'écran une fois ouverte. */
  const depli = page.getByRole("button", { name: /^Données et sources de / });
  if (await depli.count()) { await depli.first().click(); await page.waitForTimeout(600); }
  const texte = (await page.locator("body").innerText()).replace(/[  ]/g, " ");
  verifier(/par habitant/i.test(texte), `${nom} : le montant par habitant est affiché`);
  verifier(texte.includes(`${attendu} hab`), `${nom} (Melun, ${an}) : la population du calcul de l'OFGL, ${attendu} hab., est écrite à l'écran`);
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("population du calcul écrite partout : zéro échec");
