/* LES INTITULÉS DE PROJETS SE LISENT EN ENTIER, OU S'ABRÈGENT ENTRE DEUX MOTS (V10.1 P1-2, 15/12/2026).
 * Mesuré : téléphone, liste des projets et recherche : intitulé entier, jamais coupé. Ordinateur, carte budget de Ma
 * commune : coupé à deux lignes par le navigateur, au milieu d'un mot. Propriétés gardées :
 *   - téléphone 390 x 844 : l'intitulé long est entier dans la liste des projets et dans la recherche, sans coupe ;
 *   - ordinateur 1440 x 900 : dans la carte budget, l'intitulé s'arrête à la fin d'un mot (« … »), jamais coupé par le
 *     navigateur, et le lecteur d'écran entend l'intitulé entier.
 * Usage : node apps/mobile/tests/projets-intitules-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const LONG = "Accompagnement des familles et des jeunes dans les quartiers prioritaires de la politique de la ville et mise en place du coaching scolaire renforce";
const projets = { v: 1, d: "77", mis_a_jour_le: "2026-07-24", releve_le: "2026-12-15", exercices: ["2025", "2024"], dispositifs: { DPV: "Dotation politique de la ville" },
  communes: { "77288": [{ annee: 2024, dispositif: "DPV", intitule: LONG, subvention: 27031, cout: 27031 }] } };
const coupeDe = (p) => p.evaluate(() => [...document.querySelectorAll("div,span")].filter(e => e.childElementCount === 0 && e.textContent.includes("coaching scolaire"))
  .map(e => ({ entier: e.textContent.includes("renforce"), coupe: e.scrollHeight > e.clientHeight + 2 })));
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [plateforme, W, H, m] of [["téléphone", 390, 844, true], ["ordinateur", 1440, 900, false]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: m, hasTouch: m, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/projets/77.json", r => r.fulfill({ json: projets }));
  const p = await ctx.newPage();
  if (m) {
    await p.goto(BASE + "/finances?detail=1&projets=coaching", { waitUntil: "networkidle" }); await p.waitForTimeout(2500);
    const l = await coupeDe(p);
    verifier(l.length > 0 && l.every(x => x.entier && !x.coupe), `${plateforme}, liste des projets : intitulé entier, sans coupe (${JSON.stringify(l)})`);
    await p.goto(BASE + "/recherche", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
    await p.locator("input").first().fill("coaching"); await p.waitForTimeout(2500);
    const r = await coupeDe(p);
    verifier(r.length > 0 && r.every(x => x.entier && !x.coupe), `${plateforme}, recherche : intitulé entier, sans coupe (${JSON.stringify(r)})`);
  } else {
    await p.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await p.waitForTimeout(2500);
    const plus = p.getByText("Plus de détails sur le budget").first();
    if (await plus.count()) { await plus.click(); await p.waitForTimeout(800); }
    const ligne = p.getByTestId("projet-bureau").first();
    const vu = await ligne.count() ? await ligne.evaluate(e => ({ texte: e.textContent, coupe: e.scrollHeight > e.clientHeight + 2, label: e.getAttribute("aria-label") })) : null;
    verifier(!!vu && !vu.coupe, `${plateforme}, carte budget : aucune coupe par le navigateur (${vu && vu.texte})`);
    const avant = vu ? vu.texte.split("…")[0] : "";
    verifier(!!vu && vu.texte.includes("…") && LONG.startsWith(avant) && /\s/.test(LONG[avant.length] || ""), `${plateforme}, carte budget : abrégé à la fin d'un mot, marqué « … »`);
    verifier(!!vu && (vu.label || "").includes("coaching scolaire renforce"), `${plateforme}, carte budget : le lecteur d'écran entend l'intitulé entier`);
  }
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("intitulés des projets : zéro échec");
