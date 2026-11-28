/* FILTRER LES VOTES PAR NATURE (28/11/2026, retour du testeur William A.) et DIRE CE QUI MANQUE SUR UN AMENDEMENT.
 * Les scrutins sont SERVIS PAR LE TEST (titres sur le modèle officiel de l'Assemblée). Ce que le test prouve :
 * - « Tous » est choisi d'office et montre tout ; chaque filtre ne garde que sa nature ; « Autres » reçoit le reste ;
 * - chaque bouton est une cible d'au moins 44 px et dit s'il est choisi ;
 * - la fiche d'un amendement dit que son contenu n'est pas repris ; celle d'un texte de loi ne le dit pas.
 * Usage : node apps/mobile/tests/parlement-filtre-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const ok = (c, m) => { console.log((c ? "ok    " : "ECHEC ") + m); if (!c) echecs++; };

const SOURCE = { producteur_affiche: "Assemblée nationale (essai)", licence: "Licence Ouverte 2.0", url: "https://exemple.invalid", releve_le: "2026-11-28" };
const TITRES = [
  ["101", "l'ensemble du projet de loi relatif à l'essai (première lecture)."],
  ["102", "l'article 2 du projet de loi relatif à l'essai (première lecture)."],
  ["103", "l'amendement n° 12 de M. Essai à l'article 2 du projet de loi relatif à l'essai (première lecture)."],
  ["104", "le sous-amendement n° 3 de Mme Essai à l'amendement n° 12 du Gouvernement."],
  ["105", "la motion de rejet préalable déposée sur le projet de loi relatif à l'essai."],
  ["106", "la déclaration du Gouvernement suivie d'un débat."],
];
const scrutins = TITRES.map(([n, t], i) => ({ n, d: `2026-11-${10 + i}`, t, ty: "scrutin public ordinaire", s: "adopté",
  dec: { pour: 300, contre: 200, abstentions: 10 }, url: "https://exemple.invalid/scrutin/" + n, lot: 0 }));
const index = { v: 2, source: SOURCE, total_source: 6, total_publics: 6, taille_lot: 64, scrutins };
const paquet = { v: 2, source: SOURCE, lot: 0, scrutins: scrutins.map(x => ({ ...x, u: "VTS" + x.n, groupes: [] })) };

const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const erreurs = []; page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
await page.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ tailleTexte: 16, espacement: 1.5, contraste: "normal", policeDyslexie: false, animationsReduites: true, modeDaltonien: false, masquerImages: false, themes: [], mode: "clair", prenom: "Test" })));
await page.route("**/scrutins-index.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(index) }));
await page.route("**/scrutins-details/0000.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(paquet) }));
await page.goto(BASE + "/scrutins", { waitUntil: "networkidle" });

const cartes = page.locator('[aria-label^="Scrutin n°"]');
await cartes.first().waitFor({ timeout: 20000 });
const numeros = async () => (await cartes.evaluateAll(n => n.map(e => e.getAttribute("aria-label")))).map(l => l.match(/n°(\d+)/)[1]).sort();
const puce = l => page.getByLabel("Afficher : " + l, { exact: true });

ok((await numeros()).length === 6, "« Tous » montre les 6 scrutins d'office");
ok(await puce("Tous").getAttribute("aria-pressed") === "true", "« Tous » est annoncé comme choisi");
const tailles = await page.getByTestId("filtre-nature").locator('[aria-label^="Afficher : "]').evaluateAll(n => n.map(e => Math.round(e.getBoundingClientRect().height)));
ok(tailles.length === 7 && tailles.every(h => h >= 44), "7 boutons de filtre, tous d'au moins 44 px de haut (" + tailles.join(",") + ")");

for (const [libelle, attendu] of [["Textes de loi", "101"], ["Articles", "102"], ["Amendements", "103"], ["Sous-amendements", "104"], ["Motions", "105"], ["Autres", "106"]]) {
  await puce(libelle).click(); await page.waitForTimeout(150);
  const vus = await numeros();
  ok(vus.length === 1 && vus[0] === attendu, `« ${libelle} » ne garde que le scrutin ${attendu} (vu : ${vus.join(",") || "aucun"})`);
  ok(await puce(libelle).getAttribute("aria-pressed") === "true", `« ${libelle} » est annoncé comme choisi`);
}

/* La fiche : un amendement dit ce qui manque ; un texte de loi non. */
await puce("Amendements").click(); await page.waitForTimeout(150);
await cartes.first().click(); await page.waitForTimeout(400);
ok(await page.getByTestId("amendement-contenu").count() === 1, "la fiche d'un amendement dit que son contenu n'est pas repris");
ok((await page.getByTestId("amendement-contenu").innerText()).includes("source officielle"), "et renvoie à la source officielle");
if (CAP) await page.screenshot({ path: CAP + "/parlement-filtre-amendement.png" });
await puce("Textes de loi").click(); await page.waitForTimeout(150);
await cartes.first().click(); await page.waitForTimeout(400);
ok(await page.getByTestId("amendement-contenu").count() === 0, "la fiche d'un texte de loi ne parle pas d'amendement");

ok(erreurs.length === 0, "aucune erreur de page" + (erreurs.length ? " : " + erreurs.join(" | ") : ""));
await nav.close();
process.exit(echecs ? 1 : 0);
