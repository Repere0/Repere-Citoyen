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
  verifier(await section.isVisible() && /Délibérations publiées|\d+ délibérations du conseil municipal publiées/.test(await section.innerText()), `${nom} : la section des délibérations publiées est visible`);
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
/* 5. (porteur, 15/12/2026 : « une réponse pour chaque commune ») Melun ne publie pas ses délibérations en données
   ouvertes : la page de la commune à l'ordinateur et l'écran « Délibérations » le DISENT, au lieu de se taire. L'accueil
   du téléphone garde sa règle des 2 écrans (contrôle 4 : pas de carte). */
for (const [nom, vue, chemin] of [["ordinateur, Ma commune", { width: 1440, height: 900 }, "/chez-vous"], ["mobile, écran Délibérations", { width: 390, height: 844 }, "/deliberations"]]) {
  const ctx = await nav.newContext({ viewport: vue, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route(/\/data\/deliberations\/\d+\.json/, r => r.fulfill({ status: 200, contentType: "application/json", body: PAQUET }));
  const page = await ctx.newPage();
  await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const absent = page.getByTestId("deliberations-absentes");
  const texte = await absent.innerText().catch(() => "");
  verifier(/Les délibérations de Melun ne sont pas disponibles dans Repère/.test(texte) && /Cela ne signifie pas qu'aucune décision/.test(texte) && (chemin === "/chez-vous" ? /Pourquoi, et où les trouver/.test(texte) : /n'en publie pas en données ouvertes/.test(texte) && /publie ses actes sur son site/.test(texte)),
    `${nom} : Melun, sans délibérations publiées, une phrase vraie le dit (« ${texte.replace(/\n/g, " ").slice(0, 90)} »)`);
  verifier(await page.getByTestId("deliberation").count() === 0, `${nom} : aucune liste vide`);
  if (CAP) await page.screenshot({ path: `${CAP}/deliberations-absentes-${vue.width}.png` });
  await ctx.close();
}
/* 6. LE VOLUME DE CACHAN (porteur, 23/12/2026, #122) : 1 054 délibérations dans une commune. Cinq lignes à l'écran, pas 1 054 ;
   la plus ancienne se trouve par la recherche ; processeur bridé par quatre, comme un téléphone lent. */
{
  const T = ["Subvention à une association sportive de la ville", "Modification du tableau des effectifs du personnel communal", "Acquisition d'une parcelle et déclassement du domaine public communal, autorisation donnée au maire de signer les actes", "Règlement intérieur de la restauration scolaire"];
  const decisions = Array.from({ length: 1054 }, (_, i) => ({ id: String(i).padStart(16, "0"), insee: "94016", date: new Date(Date.UTC(2026, 11, 17) - i * 2 * 864e5).toISOString().slice(0, 10), numero: `ESSAI-${1054 - i}`,
    sujet: i === 1053 ? "ESSAI Installation du premier conseil relevé" : `ESSAI ${T[i % 4]} (${i})`, matiere: null, lien_source: null, jeu: "https://www.data.gouv.fr/datasets/x/" }));
  const corpsCachan = JSON.stringify({ ...JSON.parse(PAQUET), decisions });
  /* Même volume pour une intercommunalité (24/12/2026, #106) : même liste, même pagination. */
  const EPCI = "200059228", corpsEpci = JSON.stringify({ ...JSON.parse(PAQUET), epci: { [EPCI]: { nom: "CA Grand Paris Sud Seine Essonne Sénart", communes: ["77251"], licence: "Creative Commons Attribution" } }, decisions: decisions.map(x => ({ ...x, insee: null, epci: EPCI })) });
  for (const [nom, vue, dep, insee, corps] of [["Cachan, mobile", { width: 360, height: 800 }, "94", "94016", corpsCachan], ["Cachan, ordinateur", { width: 1440, height: 900 }, "94", "94016", corpsCachan], ["Intercommunalité, mobile", { width: 360, height: 800 }, "77", "77251", corpsEpci]]) {
    const ctx = await nav.newContext({ viewport: vue, serviceWorkers: "block" });
    await ctx.addInitScript(x => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify(x)); }, { d: dep, c: insee });
    await ctx.route(/\/data\/deliberations\/\d+\.json/, r => r.fulfill({ status: 200, contentType: "application/json", body: corps }));
    const page = await ctx.newPage(), erreurs = []; page.on("pageerror", e => erreurs.push(e.message));
    await (await ctx.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(BASE + (vue.width < 1000 ? "/deliberations" : "/chez-vous"), { waitUntil: "networkidle" });
    const items = page.getByTestId("deliberation"); await items.first().waitFor({ timeout: 20000 });
    const section = page.getByTestId("deliberations"), t = await section.innerText(), h = (await section.boundingBox()).height;
    verifier(await items.count() === 5 && /1\s054 délibérations/.test(t), `${nom} : cinq lignes affichées sur 1 054, et le total est dit`);
    /* cinq titres longs : le plafond garde contre une hauteur qui suivrait le total */ verifier(h < (dep === "77" ? 1400 : 1300) /* + la mention « votées par » */, `${nom} : la section tient en ${Math.round(h)} px`);
    for (let i = 0; i < 6; i++) await page.getByRole("button", { name: "Voir 5 délibérations de plus" }).click();
    verifier(await items.count() === 35, `${nom} : « Voir 5 de plus », six fois (${await items.count()})`);
    const avant = Date.now(); await page.getByTestId("deliberations-recherche").fill("premier conseil");
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="deliberation"]').length === 1, null, { timeout: 10000 }).catch(() => {});
    const ms = Date.now() - avant;
    verifier(await items.count() === 1 && /ESSAI-1$|n° ESSAI-1\b/m.test(await items.first().innerText()), `${nom} : la plus ancienne se trouve par la recherche`);
    verifier(ms < 1500, `${nom} : recherche dans 1 054 délibérations en ${ms} ms, processeur bridé par quatre`);
    verifier(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nom} : aucun débordement`);
    verifier(erreurs.length === 0, `${nom} : aucune erreur JavaScript ${erreurs[0] || ""}`);
    if (CAP) await page.screenshot({ path: `${CAP}/deliberations-cachan-${vue.width}.png` });
    await ctx.close();
  }
  console.log(`paquet de 1 054 délibérations : ${Math.round(corpsCachan.length / 1024)} Ko bruts`);
}
/* 7. Lieusaint : pas de délibérations ouvertes, mais son intercommunalité en a (porteur, 09/12/2026) : la section le dit */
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
  verifier(/publiées par CA Grand Paris Sud Seine Essonne Sénart en données ouvertes \(Creative Commons Attribution\)/.test(t), `${nom}, Lieusaint : la source nomme l'intercommunalité et la licence`);
  const adresse = new URL(page.url());
  verifier(/^\/(deliberations|chez-vous)$/.test(adresse.pathname) && !/\d{5}/.test(adresse.pathname + adresse.search), `${nom}, Lieusaint : aucune commune dans l'adresse envoyée (${adresse.pathname}${adresse.search})`);
  if (nom === "mobile") {
    const ecran = await page.locator("body").innerText();
    verifier(/Ce qu'a voté votre intercommunalité/.test(ecran) && !/Ce qu'a voté le conseil municipal/.test(ecran), "mobile, Lieusaint : le titre de l'écran ne parle pas du conseil municipal");
    if (CAP) await page.screenshot({ path: `${CAP}/deliberations-epci-390.png`, fullPage: true });
    await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
    const c = await page.getByTestId("carte-deliberations").innerText().catch(() => "");
    verifier(/intercommunalité/i.test(c) && /pas par la commune/.test(c), `mobile, Lieusaint : la carte de l'accueil le dit aussi (${c.replace(/\n/g, " | ")})`);
  }
  await ctx.close();
}
/* 26/12/2026 (porteur) : sans licence déclarée, rien n'est publié, et l'écran dit pourquoi ; une ville peut n'en déclarer que pour une partie. */
for (const [d, c, decisions, attendu] of [["91", "91340", [], /en met en ligne, sans déclarer de licence/], ["94", "94016", [{ id: "x", insee: "94016", date: "2022-05-01", numero: "1", sujet: "Budget", matiere: null, lien_source: null, jeu: null }], /d'autres en ligne sans déclarer de licence/]]) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(([d, c]) => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d, v: c, c })); }, [d, c]);
  await ctx.route(new RegExp(`/deliberations/${d}\\.json`), r => r.fulfill({ json: { v: 1, maj: "2026-12-26", source: {}, decisions, epci: {}, licences: decisions.length ? { [c]: ["Licence Ouverte"] } : {}, sans_licence: [c] } }));
  const p = await ctx.newPage(); await p.goto(BASE + "/deliberations", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
  verifier(attendu.test(await p.locator("body").innerText()), `${c} : l'écran dit que la licence manque`);
  await ctx.close();
}
await nav.close();
console.log(echecs ? `délibérations : ${echecs} échec(s)` : "délibérations : zéro échec");
process.exit(echecs ? 1 : 0);
