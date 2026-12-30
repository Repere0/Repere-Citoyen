/* LE TEST CENTRAL : « ÉCOLE MELUN » (V10 P0-2, 15/12/2026).
 * Mesuré en production le 15/12 (docs/VERIF-TEST-CENTRAL.md) : « école Melun » rendait « Aucun résultat », alors que
 * Repère publie cinq projets d'école de Melun aidés par l'État. La recherche demandait les deux mots dans un même
 * élément, et ne cherchait pas dans les projets. Propriétés gardées, téléphone ET ordinateur :
 *   - « école Melun », Melun choisie : une section « Projets aidés par l'État de Melun » avec les seuls projets
 *     d'école de Melun, leur montant et leur source ; jamais un projet d'une autre commune ni un projet hors sujet ;
 *   - la délibération de Melun sur l'école sort aussi (le nom de la commune désigne le lieu, pas le sujet) ;
 *   - toucher un projet ouvre la liste des projets aidés, déjà filtrée sur « école ».
 * Paquets servis par le test (page.route) : la donnée de production n'est pas dans le conteneur.
 * Usage : node apps/mobile/tests/recherche-projets-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3];
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
/* Intitulés tels que publiés par la DGCL (sans accents), Melun 77288 ; une école d'une autre commune (77284). */
const projets77 = { v: 1, d: "77", mis_a_jour_le: "2026-07-24", releve_le: "2026-12-15", exercices: ["2025", "2024"],
  dispositifs: { DPV: "Dotation politique de la ville", DETR: "Dotation d'équipement des territoires ruraux" },
  communes: {
    "77288": [
      { annee: 2025, dispositif: "DPV", intitule: "Securisation et modernisation des espaces publics", subvention: 355705, cout: 444631 },
      { annee: 2025, dispositif: "DPV", intitule: "Equipement numerique des ecoles QPV", subvention: 117450, cout: 146813 },
      { annee: 2024, dispositif: "DPV", intitule: "Mise en accessibilite de l'ecole maternelle Capucin", subvention: 73336, cout: 91670 },
    ],
    "77284": [{ annee: 2025, dispositif: "DETR", intitule: "Renovation de l'ecole de Mee-sur-Seine", subvention: 1000, cout: 2000 }],
  } };
const delib77 = { v: 1, decisions: [
  { id: "m1", insee: "77288", date: "2025-06-12", numero: "2025-41", sujet: "Travaux de l'école élémentaire Pasteur", matiere: "Commande publique" },
  { id: "m2", insee: "77288", date: "2025-03-20", numero: "2025-12", sujet: "Tarifs du stationnement", matiere: "Finances" },
] };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [plateforme, W, H, mobile] of [["téléphone", 390, 844, true], ["ordinateur", 1440, 900, false]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: mobile, hasTouch: mobile, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Léa", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" }));
  });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/projets/77.json", r => r.fulfill({ json: projets77 }));
  await ctx.route("**/data/deliberations/77.json", r => r.fulfill({ json: delib77 }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/recherche", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  await page.locator("input").first().fill("école Melun"); await page.waitForTimeout(2500);
  const t = (await page.locator("main").innerText()).replace(/\s+/g, " ");
  if (process.env.DEBUG) console.log(t.slice(0, 1200));
  verifier(!/Aucun résultat/.test(t), `${plateforme} : « école Melun » ne répond plus « Aucun résultat »`);
  verifier(/Projets aidés par l'État de Melun \(2\)/i.test(t), `${plateforme} : section « Projets aidés par l'État de Melun (2) »`);
  verifier(t.includes("Equipement numerique des ecoles QPV") && t.includes("Mise en accessibilite de l'ecole maternelle Capucin"), `${plateforme} : les deux projets d'école de Melun sont listés`);
  verifier(/L'État a engagé 117\s?450\s?€ en 2025/.test(t), `${plateforme} : le montant engagé et l'année sont écrits`);
  verifier(!t.includes("Securisation") && !t.includes("Mee-sur-Seine"), `${plateforme} : ni un projet hors sujet, ni l'école d'une autre commune`);
  verifier(/Source : Direction générale des collectivités locales/.test(t), `${plateforme} : la source des projets est écrite (invariant 4)`);
  verifier(t.includes("école élémentaire Pasteur") && !t.includes("stationnement"), `${plateforme} : la délibération de Melun sur l'école sort aussi`);
  const ordre = [t.indexOf("Equipement numerique"), t.indexOf("Mise en accessibilite")];
  verifier(ordre[0] >= 0 && ordre[0] < ordre[1], `${plateforme} : le projet le plus récent d'abord (2025 avant 2024)`);
  if (CAP) await page.screenshot({ path: `${CAP}/recherche-ecole-melun-${W}.png`, fullPage: true });
  /* Toucher un projet : la liste complète des projets aidés, déjà filtrée sur le sujet. */
  const projet = page.getByText("Equipement numerique des ecoles QPV");
  if (await projet.count()) { await projet.first().click(); await page.waitForTimeout(2500); }
  const champ = page.getByTestId("recherche-projets");
  const valeur = await champ.count() ? await champ.first().inputValue() : null;
  verifier(valeur === "école", `${plateforme} : la liste des projets s'ouvre filtrée sur « école », accent compris (${valeur})`);
  const compte = page.getByTestId("compte-projets");
  const tc = await compte.count() ? (await compte.first().innerText()) : "";
  verifier(/\b2\b/.test(tc), `${plateforme} : deux projets dans la liste filtrée (« ${tc.trim()} »)`);
  if (CAP) await page.screenshot({ path: `${CAP}/projets-filtres-${W}.png` });
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("recherche école Melun : zéro échec");
