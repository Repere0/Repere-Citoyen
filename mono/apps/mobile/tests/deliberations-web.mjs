/* DÉLIBÉRATIONS RÉCENTES (porteur, 09/12/2026, 15 h 36). Écrit AVANT l'écran.
 * Paquet de test servi à la place de /data/deliberations/77.json (la première collecte réelle est celle du lendemain) ;
 * commune choisie : Pontault-Combault (77373). Mobile 390 x 844 et ordinateur 1440 x 900.
 *   - chargement à la demande : rien n'est demandé tant que la page de la commune n'est pas ouverte ;
 *   - téléphone : une carte sur l'accueil, puis l'écran « Délibérations » ; ordinateur : la section sur la page ;
 *   - 5 délibérations, la plus récente d'abord, date en toutes lettres, « Voir l'acte » ouvre l'acte ;
 *   - recherche et thèmes ; « Voir 5 de plus » ; une commune sans délibérations : aucune section.
 * Usage : node apps/mobile/tests/deliberations-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const PAQUET = fs.readFileSync(path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../tests/fixtures/deliberations/paquet-77.json"), "utf8");

const nav = await chromium.launch();
for (const [nom, vue] of [["mobile", { width: 390, height: 844 }], ["ordinateur", { width: 1440, height: 900 }]]) {
  const ctx = await nav.newContext({ viewport: vue, serviceWorkers: "block" });
  await ctx.addInitScript(() => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77373" }));
    window.__liens = []; window.open = u => { window.__liens.push(String(u)); return null; };
  });
  const demandes = [];
  await ctx.route(/\/data\/deliberations\/\d+\.json/, r => { demandes.push(r.request().url()); r.fulfill({ status: 200, contentType: "application/json", body: PAQUET }); });
  const page = await ctx.newPage();
  const erreurs = []; page.on("pageerror", e => erreurs.push(e.message));
  /* 1. Une autre page d'abord : le paquet ne doit pas être demandé */
  await page.goto(BASE + "/a-venir", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  verifier(demandes.length === 0, `${nom} : rien n'est téléchargé hors de la page de la commune (${demandes.length} demande)`);
  await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  verifier(demandes.length === 1 && /\/deliberations\/77\.json$/.test(demandes[0]), `${nom} : le paquet du département est demandé à l'ouverture de la commune (${demandes.join(", ")})`);
  /* Téléphone (porteur, 09/12/2026) : une carte sur l'accueil, puis l'écran « Délibérations » ; ordinateur : la section. */
  if (nom === "mobile") {
    const carte = page.getByTestId("carte-deliberations");
    await carte.scrollIntoViewIfNeeded().catch(() => {});
    const t = await carte.innerText().catch(() => "");
    verifier(await carte.isVisible() && /20 novembre 2026/.test(t) && /12 délibérations/.test(t), `${nom} : la carte de l'accueil (nombre et dernière délibération) (${t.replace(/\n/g, " | ")})`);
    verifier(await page.getByTestId("deliberations").count() === 0, `${nom} : pas de liste sur l'accueil (2 écrans)`);
    await carte.click(); await page.waitForTimeout(1500);
    verifier(/\/deliberations/.test(page.url()) && demandes.length === 1, `${nom} : la carte ouvre l'écran « Délibérations », sans nouveau téléchargement (${page.url()})`);
  }
  const section = page.getByTestId("deliberations");
  await section.scrollIntoViewIfNeeded().catch(() => {});
  verifier(await section.isVisible() && /Délibérations récentes/.test(await section.innerText()), `${nom} : la section « Délibérations récentes » est visible`);
  const items = page.getByTestId("deliberation");
  const textes = await items.allInnerTexts();
  verifier(textes.length === 5, `${nom} : cinq délibérations (${textes.length})`);
  verifier(/20 novembre 2026/.test(textes[0] || "") && !textes.some(t => /Budget de Cesson/.test(t)), `${nom} : la plus récente d'abord, date en toutes lettres, la commune seule`);
  /* 2. « Voir l'acte » ouvre l'acte de la source */
  await page.getByTestId("deliberation-acte").first().click(); await page.waitForTimeout(500);
  const liens = await page.evaluate(() => window.__liens);
  verifier(liens.some(u => /pontault-combault\.fr\/delib\/2026-01\.pdf$/.test(u)), `${nom} : « Voir l'acte » ouvre l'acte (${liens.join(", ")})`);
  /* 3. Recherche, thèmes, « Voir 5 de plus » */
  await page.getByTestId("deliberations-recherche").fill("urbanisme"); await page.waitForTimeout(400);
  verifier(await items.count() === 1 && /plan local d'urbanisme/.test(await items.first().innerText()), `${nom} : la recherche « urbanisme » trouve la révision du PLU`);
  await page.getByTestId("deliberations-recherche").fill(""); await page.waitForTimeout(300);
  await page.getByRole("radio", { name: "Budget" }).click(); await page.waitForTimeout(400);
  const budget = await items.allInnerTexts();
  verifier(budget.length >= 4 && budget.every(t => /budg|tarif|subvention|compte|garantie/i.test(t)), `${nom} : le thème « Budget » (${budget.length})`);
  await page.getByRole("radio", { name: "Tous" }).click(); await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Voir 5 délibérations de plus" }).click(); await page.waitForTimeout(400);
  verifier(await items.count() === 10, `${nom} : « Voir 5 de plus » (${await items.count()})`);
  verifier(await page.getByTestId("deliberation-jeu").count() >= 1, `${nom} : sans acte, le lien du jeu de données`);
  if (CAP) await page.screenshot({ path: `${CAP}/deliberations-${nom}.png`, fullPage: nom === "mobile" });
  verifier(erreurs.length === 0, `${nom} : aucune erreur JavaScript ${erreurs[0] || ""}`);
  await ctx.close();
}
/* 4. Une commune du département sans délibérations publiées : pas de section (l'accueil tient en 2 écrans) */
{
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route(/\/data\/deliberations\/\d+\.json/, r => r.fulfill({ status: 200, contentType: "application/json", body: PAQUET }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  verifier(await page.getByTestId("deliberations").count() === 0, "Melun, sans délibérations publiées : aucune section, ni liste vide");
  await ctx.close();
}
/* 5. Lieusaint : pas de délibérations ouvertes, mais son intercommunalité en a (porteur, 09/12/2026) : la section le dit */
for (const [nom, vue] of [["mobile", { width: 390, height: 844 }], ["ordinateur", { width: 1440, height: 900 }]]) {
  const ctx = await nav.newContext({ viewport: vue, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77251" })); });
  await ctx.route(/\/data\/deliberations\/\d+\.json/, r => r.fulfill({ status: 200, contentType: "application/json", body: PAQUET }));
  const page = await ctx.newPage();
  await page.goto(BASE + (nom === "mobile" ? "/deliberations" : "/chez-vous"), { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const s = page.getByTestId("deliberations");
  await s.scrollIntoViewIfNeeded().catch(() => {});
  const t = await s.innerText().catch(() => "");
  verifier(/Délibérations de votre intercommunalité/.test(t) && /Plan local de mobilités/.test(t) && !/Budget primitif/.test(t), `${nom}, Lieusaint : les délibérations de l'intercommunalité, pas celles d'une autre commune`);
  verifier(/Votées par CA Grand Paris Sud Seine Essonne Sénart/.test(t) && /ce ne sont pas des décisions du conseil municipal de Lieusaint/.test(t), `${nom}, Lieusaint : la mention « votées par l'intercommunalité, pas par la commune »`);
  if (nom === "mobile") {
    await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
    const c = await page.getByTestId("carte-deliberations").innerText().catch(() => "");
    verifier(/intercommunalité/i.test(c) && /pas par la commune/.test(c), `mobile, Lieusaint : la carte de l'accueil le dit aussi (${c.replace(/\n/g, " | ")})`);
  }
  await ctx.close();
}
await nav.close();
console.log(echecs ? `délibérations : ${echecs} échec(s)` : "délibérations : zéro échec");
process.exit(echecs ? 1 : 0);
