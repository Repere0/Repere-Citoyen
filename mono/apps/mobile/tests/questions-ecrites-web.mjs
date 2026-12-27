/* QUESTIONS ÉCRITES (porteur, 09/12/2026). Écrit AVANT l'écran.
 * Les données servies sont celles de l'échantillon (tests/fixtures/questions-ecrites), passé par le vrai script de
 * collecte : le conteneur ne joint pas l'Assemblée nationale. Mobile 390 x 844 et ordinateur 1440 x 900.
 * Usage : node apps/mobile/tests/questions-ecrites-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };

const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const SORTIE = fs.mkdtempSync(path.join(os.tmpdir(), "qe-web-"));
execFileSync("node", [path.join(RACINE, "scripts/collecte-questions-ecrites.mjs"), SORTIE,
  path.join(RACINE, "tests/fixtures/questions-ecrites/json"), path.join(RACINE, "tests/fixtures/questions-ecrites/acteur")], { stdio: "pipe" });
const servir = (ctx, absent = false) => ctx.route(/\/data\/questions-ecrites(-index\.json|\/\d{4}\.json)/, r => {
  if (absent) return r.fulfill({ status: 404, body: "" });
  const u = new URL(r.request().url()).pathname;
  const f = u.endsWith("-index.json") ? path.join(SORTIE, "questions-ecrites-index.json") : path.join(SORTIE, "questions-ecrites", path.basename(u));
  return r.fulfill({ status: 200, contentType: "application/json", body: fs.readFileSync(f, "utf8") });
});

const nav = await chromium.launch();
for (const [nom, vue] of [["mobile", { width: 390, height: 844 }], ["ordinateur", { width: 1440, height: 900 }]]) {
  const ctx = await nav.newContext({ viewport: vue, serviceWorkers: "block" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true })));
  await servir(ctx);
  const page = await ctx.newPage();
  const erreurs = []; page.on("pageerror", e => erreurs.push(e.message));
  await page.goto(BASE + "/scrutins", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const onglet = page.getByRole("tab", { name: "Questions écrites" });
  verifier(await onglet.count() === 1 && await onglet.isVisible(), `${nom} : l'onglet « Questions écrites » est visible`);
  verifier(await page.getByRole("tab", { name: "Questions au Gouvernement" }).count() === 1, `${nom} : « Questions au Gouvernement » reste à côté`);
  await onglet.click(); await page.waitForTimeout(1200);
  const items = page.getByTestId("qe-item");
  /* 27/12/2026 : au téléphone, dix à la fois ; la suite d'un geste. */
  const suite = page.getByTestId("qe-suite"); if (await suite.count()) { verifier(await items.count() === 10 && /^Voir 2 questions de plus/.test(await suite.innerText()), `${nom} : dix questions d'abord`); await suite.click(); await page.waitForTimeout(300); }
  verifier(await items.count() === 12, `${nom} : les 12 questions de l'échantillon sont listées (${await items.count()})`);
  const premier = await items.first().innerText();
  verifier(/Anne Durand|Bruno Martin|Chloé Petit/.test(premier) && /\d{4}/.test(premier) && /(Santé|Éducation nationale|Intérieur|Transports)/.test(premier), `${nom} : chaque ligne dit le député, le ministère et la date (${premier.replace(/\n/g, " | ")})`);
  verifier(/2026/.test(premier) && !/2026-\d\d-\d\d/.test(premier), `${nom} : la date est écrite en toutes lettres`);
  const champ = page.getByTestId("qe-recherche");
  await champ.fill("transports"); await page.waitForTimeout(400);
  const t = await items.count();
  verifier(t > 0 && t < 12 && (await items.allInnerTexts()).every(x => /transports/i.test(x)), `${nom} : la recherche « transports » filtre par ministère ou rubrique, chaque ligne dit pourquoi (${t})`);
  await champ.fill("chloe"); await page.waitForTimeout(400);
  verifier((await items.allInnerTexts()).every(x => /Chloé Petit/.test(x)) && await items.count() === 4, `${nom} : la recherche « chloe » filtre par député, sans accent (${await items.count()})`);
  await champ.fill("rer"); await page.waitForTimeout(400);
  verifier(await items.count() === 2 && (await items.allInnerTexts()).every(x => /RER D/.test(x)), `${nom} : la recherche « rer » trouve le mot-clé de l'analyse (${await items.count()})`);
  await champ.fill("zzzz"); await page.waitForTimeout(400);
  verifier(await items.count() === 0 && await page.getByTestId("qe-aucun").isVisible(), `${nom} : aucune question : une phrase le dit`);
  await champ.fill(""); await page.waitForTimeout(400);
  /* Le détail : la question, puis la réponse (ou l'absence de réponse, dite) */
  const avec = items.filter({ hasText: "Réponse publiée" }).first();
  await avec.getByRole("button").first().click(); await page.waitForTimeout(1200);
  const q = page.getByTestId("qe-question").first(), r = page.getByTestId("qe-reponse").first();
  verifier(await q.isVisible() && /interroge le ministre/.test(await q.innerText()) && !/<p>|&nbsp;/.test(await q.innerText()), `${nom} : le clic ouvre la question, sans balise HTML`);
  verifier(await r.isVisible() && /Le Gouvernement répond/.test(await r.innerText()), `${nom} : puis la réponse`);
  verifier(await page.getByRole("link", { name: "Lire sur le site de l'Assemblée nationale" }).count() === 1, `${nom} : la source (Assemblée nationale) est citée en lien`);
  if (process.argv[3]) await page.screenshot({ path: `${process.argv[3]}/qe-${nom}.png` });
  const sans = items.filter({ hasText: "Sans réponse" }).first();
  await sans.getByRole("button").first().click(); await page.waitForTimeout(1200);
  verifier(/pas encore de réponse/i.test(await page.getByTestId("qe-reponse").first().innerText()), `${nom} : sans réponse publiée, une phrase vraie`);
  verifier(erreurs.length === 0, `${nom} : aucune erreur JavaScript ${erreurs[0] || ""}`);
  await ctx.close();
}
/* Doctrine du vide : sans relevé publié, une phrase et le lien de la source */
{
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true })));
  await servir(ctx, true);
  const page = await ctx.newPage();
  await page.goto(BASE + "/scrutins?mode=qe", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const corps = await page.locator("body").innerText();
  verifier(/questions écrites ne sont pas encore sur cet appareil/i.test(corps) && await page.getByRole("link", { name: /source des questions écrites/i }).count() === 1, "sans relevé : une phrase vraie et un lien vers la source");
  await ctx.close();
}
/* L'INDEX DÉCOUPÉ (22/12/2026) : les récentes à l'arrivée, le reste à la première recherche seulement. */
{
  const D = fs.mkdtempSync(path.join(os.tmpdir(), "qe-dec-"));
  execFileSync("node", [path.join(RACINE, "scripts/collecte-questions-ecrites.mjs"), D, path.join(RACINE, "tests/fixtures/questions-ecrites/json"), path.join(RACINE, "tests/fixtures/questions-ecrites/acteur"), "--recentes=3", "--tranche=5"], { stdio: "pipe" });
  for (const casse of [false, true]) {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })));
    let tranches = 0, laisser; const barriere = new Promise(r => { laisser = r; });
    await ctx.route(/\/data\/questions-ecrites/, async r => { const p = new URL(r.request().url()).pathname.replace(/^\/data\//, ""); if (p.includes("tranches")) { tranches++; await barriere; if (casse && p.endsWith("0001.json")) return r.fulfill({ status: 404, body: "" }); }
      const f = path.join(D, p); return fs.existsSync(f) ? r.fulfill({ contentType: "application/json", body: fs.readFileSync(f, "utf8") }) : r.fulfill({ status: 404, body: "" }); });
    const page = await ctx.newPage(); await page.goto(BASE + "/scrutins?mode=qe", { waitUntil: "networkidle" }); await page.waitForTimeout(800);
    const items = page.getByTestId("qe-item");
    verifier(tranches === 0 && await items.count() === 3, `index découpé : 3 récentes à l'arrivée, aucune tranche demandée (${await items.count()}, ${tranches})`);
    await page.getByTestId("qe-recherche").fill("zzzz"); await page.waitForTimeout(400);
    verifier(await page.getByTestId("qe-attente").isVisible() && await page.getByTestId("qe-aucun").count() === 0, "index découpé : pendant le chargement, l'attente est dite, aucune absence affirmée");
    laisser(); await page.waitForTimeout(1200);
    if (casse) { verifier(await page.getByTestId("qe-panne").isVisible() && await page.getByTestId("qe-aucun").count() === 0, "index découpé : une tranche manque, l'écran le dit et propose de réessayer"); }
    else { verifier(await page.getByTestId("qe-aucun").isVisible(), "index découpé : liste complète, une vraie absence se dit");
      await page.getByTestId("qe-recherche").fill("chloe"); await page.waitForTimeout(400); verifier(await items.count() === 4, `index découpé : la recherche trouve les 4 questions, anciennes comprises (${await items.count()})`); }
    await ctx.close();
  }
}
await nav.close();
console.log(echecs ? `questions écrites : ${echecs} échec(s)` : "questions écrites : zéro échec");
process.exit(echecs ? 1 : 0);
