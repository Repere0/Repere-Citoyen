/* LA RECHERCHE CHERCHE AUSSI DANS LES DÉCISIONS (audit V4, R2, 15/12/2026).
 * Mesuré : « école » ne renvoyait que des communes dont le nom contient « École » ; ni les délibérations de la commune
 * retenue, ni les questions écrites n'étaient cherchées. Propriétés gardées, téléphone ET ordinateur :
 *   - une délibération de la commune choisie dont l'objet contient le mot sort dans une section « Délibérations » avec
 *     son nombre ; une délibération d'une AUTRE commune du même département ne sort jamais ;
 *   - une question écrite dont l'analyse contient le mot sort dans une section « Questions écrites » avec son nombre ;
 *   - une commune sans délibération publiée le dit, au lieu de se taire.
 * Les paquets sont servis par le test (page.route) : la donnée réelle de production n'est pas dans le conteneur.
 * Usage : node apps/mobile/tests/recherche-decisions-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3];
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const delib94 = { v: 1, source: { producteur: "Ville de Cachan", licence: "Licence Ouverte 2.0" }, decisions: [
  { id: "a", insee: "94016", date: "2025-06-12", numero: "2025-41", sujet: "Travaux de rénovation de l'école élémentaire Paul-Doumer", matiere: "Commande publique" },
  { id: "b", insee: "94016", date: "2025-03-20", numero: "2025-12", sujet: "Tarifs de la restauration scolaire", matiere: "Finances" },
  { id: "c", insee: "94076", date: "2025-05-02", numero: "2025-07", sujet: "Construction d'une école maternelle à Villejuif", matiere: "Urbanisme" },
] };
const qe = { v: 1, source: { producteur: "Assemblée nationale" }, total: 2, taille_lot: 64, questions: [
  { uid: "QANR5L17QE1", n: "1", d: "2025-01-10", auteur: { nom: "Député Un" }, ministere: "Éducation nationale", rubrique: "enseignement", analyse: "Fermetures de classes dans les écoles rurales", rep: false, lot: 0 },
  { uid: "QANR5L17QE2", n: "2", d: "2025-02-11", auteur: { nom: "Député Deux" }, ministere: "Santé", rubrique: "santé", analyse: "Déserts médicaux", rep: true, lot: 0 },
] };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [plateforme, W, H, mobile] of [["téléphone", 390, 844, true], ["ordinateur", 1440, 900, false]]) {
  for (const [commune, dep, attendues] of [["94016", "94", 1], ["77288", "77", 0]]) {
    const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: mobile, hasTouch: mobile, serviceWorkers: "block" });
    await ctx.addInitScript(([c, d]) => {
      localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Léa", prenomRepondu: true, mode: "sombre", animationsReduites: true, alertes: [] }));
      localStorage.setItem("repere.departement", JSON.stringify({ d, c }));
    }, [commune, dep]);
    /* Les paquets du test ne figurent pas au manifeste d'empreintes : sans manifeste, le client ne vérifie pas (client.js). */
    await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
    await ctx.route("**/data/deliberations/94.json", r => r.fulfill({ json: delib94 }));
    await ctx.route("**/data/deliberations/77.json", r => r.fulfill({ json: { v: 1, decisions: [{ id: "z", insee: "77067", date: "2025-01-01", sujet: "Budget de l'école de Bussy", matiere: "Finances" }] } }));
    await ctx.route("**/data/questions-ecrites-index.json", r => r.fulfill({ json: qe }));
    const page = await ctx.newPage();
    await page.goto(BASE + "/recherche", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
    await page.locator("input").first().fill("école"); await page.waitForTimeout(2500);
    const t = (await page.locator("main").innerText()).replace(/\s+/g, " ");
    if (process.env.DEBUG) console.log(t.slice(0, 900));
    const nom = commune === "94016" ? "Cachan" : "Melun";
    if (attendues) {
      verifier(/Délibérations de Cachan \(1\)/i.test(t), `${plateforme}, ${nom} : section « Délibérations de Cachan (1) »`);
      verifier(t.includes("école élémentaire Paul-Doumer"), `${plateforme}, ${nom} : la délibération sur l'école est listée`);
      verifier(!t.includes("Villejuif"), `${plateforme}, ${nom} : aucune délibération d'une autre commune (Villejuif)`);
    } else {
      verifier(/Les délibérations de Melun ne sont pas disponibles dans Repère/.test(t), `${plateforme}, ${nom} : l'absence de délibérations est dite`);
    }
    verifier(/Questions écrites \(1\)/i.test(t) && t.includes("écoles rurales"), `${plateforme}, ${nom} : section « Questions écrites (1) » avec la question sur les écoles`);
    verifier(!t.includes("Déserts médicaux"), `${plateforme}, ${nom} : une question sans le mot ne sort pas`);
    if (CAP) { await page.setViewportSize({ width: W, height: Math.max(H, 1400) }); await page.waitForTimeout(400); await page.screenshot({ path: `${CAP}/recherche-ecole-${nom}-${W}.png` }); }
    await ctx.close();
  }
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("recherche dans les décisions : zéro échec");
