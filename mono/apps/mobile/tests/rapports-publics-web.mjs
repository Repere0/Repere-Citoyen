/* LES RAPPORTS PUBLICS À L'ÉCRAN (28/12/2026). Les fichiers sont produits par la fonction de collecte réelle et servis par le test.
 * Prouvé : date, éditeur et titre sur chaque ligne ; une année demandée seulement à son ouverture ; les filtres ; la fiche et son lien ; l'attribution
 * de la DILA sur l'écran et sur la fiche ; aucun titre coupé sans « Lire tout » ; cibles de 44 px ; rien ne déborde ; l'absence de données dite.
 * Usage : node tests/rapports-publics-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
import { decouper, FICHIER, lireRapports } from "../../../scripts/collecte-rapports-publics.mjs";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3] || null;
let echecs = 0;
const ok = (c, m) => { console.log((c ? "ok    " : "ECHEC ") + m); if (!c) echecs++; };

const N = "https://www.vie-publique.fr/rapport/", brut = [];
const r = (i, plus) => brut.push({ titre: `Rapport d'essai numéro ${i}`, url: `${N}${i}-essai`, editeur: "Cour des comptes", type_rapport: ["rapport_officiel"], date_diffusion: "2026-05-04", auteur_moral: ["Cour des comptes"], thematique: ["Logement"], pagination: "80", ...plus });
for (let i = 1; i <= 14; i++) r(i, { date_diffusion: `2026-05-${String(i).padStart(2, "0")}` });
r(20, { titre: "Rapport d'information déposé par la commission des finances sur la situation du logement social et de l'hébergement d'urgence en Île-de-France", date_diffusion: "2026-11-20", editeur: "Assemblée nationale", auteur_moral: ["Assemblée nationale. Commission des finances"], type_rapport: ["rapport_parlementaire"] });
r(21, { date_diffusion: "2026-10-02", editeur: "Sénat", auteur_moral: ["Sénat"], url_document: "https://www.senat.fr/notice-rapport/2025/r25-900-notice.html" });
r(22, { date_diffusion: "2026-10-03", editeur: "Sénat", auteur_moral: ["Sénat"], url_document: "https://www.senat.fr/notice-rapport/2025/r25-901-notice.html" });
r(30, { date_diffusion: "2025-03-01", editeur: "Banque de France", auteur_moral: ["Banque de France"] });
const { entrees, bilan } = lireRapports(brut, { jour: "2026-12-28", dejaSenat: new Set(["r25-901"]) });
const servis = decouper(entrees, { jour: new Date().toISOString().slice(0, 10), senat: bilan.senat, source: { producteur: "Vie-publique.fr/DILA", licence: "Licence Ouverte 2.0", url: FICHIER, fichier: "vp_rapports.json", maj: "2026-12-27" } });

const nav = await chromium.launch();
async function ouvrir({ largeur = 390, sans = false } = {}) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 844 }, isMobile: largeur < 600, hasTouch: largeur < 600 }), page = await ctx.newPage(), demandes = [];
  await page.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ animationsReduites: true })));
  await page.route("**/data/rapports-publics/**", x => {
    const c = x.request().url().split("/data/")[1].split("?")[0]; demandes.push(c);
    return !sans && servis[c] ? x.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(servis[c]) }) : x.fulfill({ status: 404, body: "" });
  });
  await page.goto(BASE + "/rapports-publics", { waitUntil: "networkidle" });
  return { ctx, page, demandes };
}
const petites = page => page.evaluate(() => [...document.querySelectorAll('[role="button"],[role="link"],a,button,input')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && (b.height < 44 || b.width < 44); }).map(e => (e.getAttribute("aria-label") || e.textContent || "").slice(0, 40)));
const ATTRIBUTION = ["Vie-publique.fr/DILA", "Licence Ouverte 2.0", "vp_rapports.json", "27 décembre 2026", FICHIER];

try {
  const { ctx, page, demandes } = await ouvrir();
  const cartes = page.getByTestId("carte-rapport"), nombre = () => page.getByTestId("nombre-rapports").innerText();
  await cartes.first().waitFor({ timeout: 20000 });
  ok(JSON.stringify([...new Set(demandes)].sort()) === JSON.stringify(["rapports-publics/2026.json", "rapports-publics/index.json"]), "à l'ouverture : l'index et la dernière année, rien d'autre : " + demandes.join(", "));
  const haut = await page.evaluate(() => ["phrase-rapports", "carte-rapport"].map(t => document.querySelector(`[data-testid="${t}"]`)?.getBoundingClientRect()).map(b => b && [b.top, b.bottom]));
  ok(haut[0] && haut[1] && haut[0][1] < haut[1][0] && haut[1][0] < 600, "une phrase de lecture en tête, et le premier rapport au premier écran");
  ok(/^20 novembre 2026 · Assemblée nationale/.test(await cartes.first().innerText()), "la ligne dit la date et l'éditeur : " + (await cartes.first().innerText()).slice(0, 50).replace(/\n/g, " / "));
  ok(await nombre() === "16 rapports, 2026", "le nombre est celui des lignes, sans le rapport déjà au Sénat : " + await nombre());
  const dates = await page.evaluate(() => [...document.querySelectorAll('[data-testid="carte-rapport"]')].map(e => e.dataset.date));
  ok(dates.length === 10 && [...dates].sort().reverse().join() === dates.join(), "dix lignes, de la plus récente à la plus ancienne");
  const coupes = await page.evaluate(() => [...document.querySelectorAll('[data-testid="carte-rapport"]')].filter(c => { const t = c.querySelector('[data-testid="titre-rapport"]'); return !t || (t.scrollHeight > t.clientHeight + 2 && !/Lire tout/.test(c.textContent)); }).length);
  ok(coupes === 0, `aucun titre coupé sans « Lire tout » (${coupes})`);
  const p = await petites(page); ok(p.length === 0, "cibles de 44 px au moins : " + p.join(" | "));
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "rien ne déborde en largeur");
  const src = await page.getByTestId("source-rapports").innerText(); ok(ATTRIBUTION.every(x => src.includes(x)), "attribution complète sur l'écran : " + src);
  ok(/non répétés ici : 1\./.test(await page.locator("body").innerText()), "le nombre de rapports non répétés est écrit");
  if (CAP) await page.screenshot({ path: `${CAP}/rapports-publics.png` });
  await page.getByTestId("voir-plus-rapports").click(); ok(await cartes.count() === 16, "« Voir plus » donne la suite");
  await page.getByTestId("origine-senat").click();
  ok(await nombre() === "1 rapport, 2026" && await page.getByTestId("renvoi-senat").count() === 1, "filtre Sénat : une ligne, et le nombre renvoyé vers Travaux du Sénat");
  await page.getByTestId("origine-senat").click(); await page.getByTestId("recherche-rapports").fill("hebergement");
  ok(await nombre() === "1 rapport, 2026", "recherche sans accent : une ligne");
  await cartes.first().getByRole("link").click(); await page.getByTestId("fiche-rapport").waitFor();
  const fiche = await page.getByTestId("fiche-rapport").innerText();
  ok(/Rapport parlementaire/i.test(fiche) && /80 pages/.test(fiche) && /Île-de-France/.test(fiche) && ATTRIBUTION.every(x => fiche.includes(x)), "la fiche : type, longueur, titre entier, attribution");
  if (CAP) await page.screenshot({ path: `${CAP}/rapports-publics-fiche.png` });
  await page.getByRole("button", { name: "Fermer la fiche" }).click(); await page.getByTestId("recherche-rapports").fill("zzz");
  ok(/Aucun rapport ne correspond/.test(await page.locator("body").innerText()), "une recherche vide le dit");
  await page.getByTestId("recherche-rapports").fill(""); await page.getByTestId("ouvrir-filtres").click(); await page.getByTestId("feuille-filtres").waitFor();
  await page.getByTestId("filtre-editeur").fill("cour"); await page.getByRole("button", { name: "Filtrer sur l'éditeur Cour des comptes" }).click(); await page.getByTestId("voir-resultats").click(); await page.waitForTimeout(300);
  ok(await nombre() === "14 rapports, 2026", "filtre par éditeur : " + await nombre());
  await page.getByTestId("ouvrir-filtres").click(); await page.getByRole("button", { name: "Année : 2025" }).click(); await page.getByTestId("voir-resultats").click(); await page.waitForTimeout(600);
  ok(await nombre() === "1 rapport, 2025" && demandes.includes("rapports-publics/2025.json"), "une autre année est demandée à son ouverture, et l'éditeur choisi avant ne la vide pas : " + await nombre());
  await ctx.close();

  const pc = await ouvrir({ largeur: 1440 }); await pc.page.getByTestId("carte-rapport").first().waitFor({ timeout: 20000 });
  ok(await pc.page.getByTestId("filtres-colonne").count() === 1 && await pc.page.getByTestId("ouvrir-filtres").count() === 0, "ordinateur : les filtres sont en colonne");
  if (CAP) await pc.page.screenshot({ path: `${CAP}/rapports-publics-pc.png` });
  await pc.ctx.close();
  const moyen = await ouvrir({ largeur: 1024 }); await moyen.page.getByTestId("carte-rapport").first().waitFor({ timeout: 20000 });
  const bord = await moyen.page.getByTestId("origine-autres").evaluate(e => e.getBoundingClientRect().right);
  ok(bord <= 1024 - 16, `1 024 px : la dernière origine est entière (bord à ${Math.round(bord)} px)`); await moyen.ctx.close();
  let coupe = true; const pan = await ouvrir();
  await pan.page.route("**/data/rapports-publics/2025.json*", x => (coupe ? x.abort() : x.fallback()));
  const an25 = async () => { await pan.page.getByTestId("ouvrir-filtres").click(); await pan.page.getByRole("button", { name: "Année : 2025" }).click(); await pan.page.getByTestId("voir-resultats").click(); await pan.page.waitForTimeout(900); };
  await an25(); ok(/n'est pas encore sur cet appareil/.test(await pan.page.locator("body").innerText()), "une année qui n'arrive pas : l'écran le dit");
  coupe = false; await an25(); ok(await pan.page.getByTestId("carte-rapport").count() === 1, "réseau revenu : retoucher l'année la redemande"); await pan.ctx.close();
  const vide = await ouvrir({ sans: true }); await vide.page.waitForTimeout(1500);
  ok(/ne sont pas encore sur cet appareil/.test(await vide.page.locator("body").innerText()), "sans données : l'écran le dit et renvoie au site officiel"); await vide.ctx.close();
} finally { await nav.close(); }
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
