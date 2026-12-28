/* LE BUDGET DU DÉPARTEMENT ET DE LA RÉGION À L'ÉCRAN (28/12/2026), avec les données publiées.
 * Prouvé : on y arrive depuis Finances ; les montants affichés sont ceux du fichier ; trois chiffres, la date et la source ; Paris le dit ; aucun
 * autre territoire cité ; deux écrans au plus ; fichier absent : une phrase, jamais un zéro.
 * Usage : node tests/budget-territoire-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3] || null;
let echecs = 0;
const ok = (c, m) => { console.log((c ? "ok    " : "ECHEC ") + m); if (!c) echecs++; };
const lire = async u => (await fetch(`${BASE}/data/${u}`)).json();
const eur = n => `${n.toLocaleString("fr-FR").replace(/\s/g, " ")} €`, plat = t => t.replace(/\s+/g, " ");
const nav = await chromium.launch();
async function ouvrir(d, c, chemin, { sans = null, largeur = 390 } = {}) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 844 } }), page = await ctx.newPage();
  await page.addInitScript(x => { localStorage.setItem("repere.departement", JSON.stringify(x)); localStorage.setItem("repere.profil", JSON.stringify({ animationsReduites: true })); }, { d, c });
  if (sans) await page.route(sans, x => x.fulfill({ status: 404, body: "" }));
  await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(800);
  return { ctx, page, texte: async () => plat(await page.locator("body").innerText()) };
}
const derniere = c => { const an = Object.keys(c).sort().at(-1); return { an, ex: c[an] }; };
try {
  const dep = derniere((await lire("departments/77.json")).comptes_departement), reg = derniere((await lire("comptes-regions.json")).regions["11"]);
  const a = await ouvrir("77", "77288", "/finances");
  await a.page.getByTestId("vers-budget-departement").click(); await a.page.getByTestId("chiffres-territoire").waitFor({ timeout: 15000 });
  const chiffres = async p => plat(await p.getByTestId("chiffres-territoire").innerText());
  let t = await a.texte(), c = await chiffres(a.page);
  ok(t.includes(`En ${dep.an}, le département a dépensé ${eur(dep.ex[4])} par habitant`), "depuis Finances : la phrase, avec le montant du fichier");
  ok([4, 8, 6].every(i => c.includes(eur(dep.ex[i]))), "dépenses, investissement, dette : les montants du fichier : " + c);
  ok(/Source : OFGL\/DGFiP — Licence Ouverte 2\.0 — mise à jour du \d/.test(t), "source, licence et date écrites");
  ok(/collèges/.test(t) && !/médiane|moyenne des|autres départements/i.test(t), "ce qu'il décide, sans aucune comparaison");
  const h = await a.page.evaluate(() => Math.max(...[...document.querySelectorAll('[role="main"]')].map(e => e.scrollHeight)));
  ok(h > 0 && h <= 1688, `deux écrans au plus : ${h} px`);
  if (CAP) await a.page.screenshot({ path: `${CAP}/budget-departement.png` });
  await a.page.getByRole("tab", { name: "Région" }).click(); await a.page.waitForTimeout(1200); t = await a.texte(); c = await chiffres(a.page);
  ok(t.includes(`En ${reg.an}, la région a dépensé ${eur(reg.ex[4])} par habitant`) && c.includes(eur(reg.ex[6])) && /lycées/.test(t), "la région : ses montants et ce qu'elle décide");
  if (CAP) await a.page.screenshot({ path: `${CAP}/budget-region.png` });
  await a.page.getByRole("tab", { name: "Commune" }).click(); await a.page.waitForTimeout(800);
  ok(/\/finances/.test(a.page.url()), "« Commune » ramène à Finances"); await a.ctx.close();

  const p = await ouvrir("75", "75056", "/budget-territoire");
  ok(await p.page.getByTestId("note-paris").count() === 1, "Paris : une seule collectivité, dit à l'écran");
  await p.page.getByRole("button", { name: /Année par année/ }).click(); await p.page.waitForTimeout(400);
  const ans = plat(await p.page.getByTestId("annees-territoire").innerText());
  ok(/2019/.test(ans) && !/2018/.test(ans), "Paris : rien avant 2019 : " + ans.slice(-40)); await p.ctx.close();

  const v = await ouvrir("77", "77288", "/budget-territoire?niveau=region", { sans: "**/data/comptes-regions.json*" });
  ok(/ne sont pas sur cet appareil/.test(await v.texte()) && await v.page.getByTestId("chiffres-territoire").count() === 0, "fichier absent : une phrase et un lien, aucun montant"); await v.ctx.close();
  const pc = await ouvrir("77", "77288", "/budget-territoire", { largeur: 1440 }); if (CAP) await pc.page.screenshot({ path: `${CAP}/budget-departement-pc.png` }); await pc.ctx.close();
} finally { await nav.close(); }
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
