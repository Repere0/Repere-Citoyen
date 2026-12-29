/* PARTICIPATION DEPUIS 1965 (porteur, captures du 29/12/2026 à 18 h 24 et 18 h 31). Mesuré sur main : le titre promettait
 * « combien d'électeurs », l'écran donnait des pourcentages ; « 73,7 %, puis 72,0 % » ne disait pas quel tour ; onze lignes
 * de texte, aucun dessin ; aucune phrase de lecture. Attendu : titre juste, tours nommés, phrase de lecture, onze colonnes
 * à toucher, un tableau équivalent pour le lecteur d'écran, des colonnes à 3:1 au moins, aucune barre tronquée.
 * Usage : node apps/mobile/tests/participation-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
for (const [w, mode] of [[320, "sombre"], [390, "clair"], [1440, "sombre"]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(m => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: m, alertes: [] })), mode);
  const page = await ctx.newPage();
  await page.goto(BASE + "/presidentielles-passees", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const t = await page.evaluate(() => document.querySelector("[role=main]").innerText);
  verifier(/Quelle a été la participation depuis 1965[\s\u202f\u00a0]*\?/.test(t) && !/Combien d'électeurs/.test(t), `${w} px : le titre dit « participation »`);
  verifier(!/, puis /.test(t) && /1er tour/.test(t) && /2nd tour/.test(t), `${w} px : les tours sont nommés (1er tour, 2nd tour), plus de « puis »`);
  verifier(/Au second tour, la participation est passée de 84,3\s% en 1965 à 72,0\s% en 2022\./.test(await page.getByTestId("phrase-participation").innerText().catch(() => "")), `${w} px : la phrase de lecture est là`);
  verifier(await page.locator("[data-testid^=annee-][role=tab]").count() === 11, `${w} px : onze colonnes à toucher`);
  const lab = await page.getByTestId("annee-1969").getAttribute("aria-label").catch(() => "");
  verifier(/1969 : 2nd tour 68,9\s%, 1er tour 77,6\s%/.test(lab || ""), `${w} px : chaque colonne dit ses deux tours au lecteur d'écran (« ${lab} »)`);
  verifier(await page.locator("[data-testid=tableau-participation][role=table] [role=row]").count() === 12, `${w} px : un tableau équivalent (en-tête + 11 élections)`);
  /* Barres sans axe tronqué : la colonne de 1974 (87,3 %) mesure 87,3 % de la hauteur du dessin, à 2 px près. */
  const r = await page.evaluate(() => { const g = document.querySelector("[data-testid=graphique-participation]").getBoundingClientRect().height; const b = document.querySelector("[data-testid=annee-1974] > div").getBoundingClientRect().height; return { g, b }; });
  verifier(Math.abs(r.b - r.g * 0.873) <= 2, `${w} px : les colonnes partent de 0 (1974 : ${Math.round(r.b)} px sur ${Math.round(r.g)})`);
  await page.getByTestId("annee-1969").click(); await page.waitForTimeout(150);
  verifier(/68,9\s%[\s\S]*1969[\s\S]*1er tour : 77,6\s%/.test(await page.getByTestId("chiffre-participation").innerText()), `${w} px : toucher 1969 met 68,9 % en tête, le 1er tour dessous`);
  const c = await page.evaluate(() => {
    const lum = s => { const [r, g, b] = s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const fond = getComputedStyle(document.querySelector("[data-testid=chiffre-participation]").parentElement).backgroundColor.match(/\d+/g).slice(0, 3).map(Number);
    const e = document.querySelector("[data-testid=annee-2022] > div"), s = getComputedStyle(e), o = parseFloat(s.opacity);
    const c = s.backgroundColor.match(/\d+/g).slice(0, 3).map(Number).map((v, i) => v * o + fond[i] * (1 - o));
    const a = lum(`rgb(${c.join(",")})`), b = lum(`rgb(${fond.join(",")})`); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); });
  verifier(c >= 3, `${w} px (${mode}) : une colonne non choisie se voit, contraste ${c.toFixed(2)}:1 (3:1 au moins)`);
  /* 29/12/2026 (porteur, 18 h 54) : les précisions restent, dans des bulles fermées d'emblée. */
  verifier(await page.getByTestId("methode-passees-bulle").count() === 0 && await page.getByTestId("detail-election-bulle").count() === 0, `${w} px : « Méthode et source » et « Les chiffres de … » sont fermées d'emblée`);
  await page.getByTestId("methode-passees-bouton").click(); await page.waitForTimeout(150);
  verifier(/au plus bas à 68,9\s%[\s\S]*relevées par Repère le/.test(await page.getByTestId("methode-passees-bulle").innerText().catch(() => "")), `${w} px : la bulle « Méthode et source » garde le plus bas, le plus haut et la date du relevé`);
  verifier(await page.evaluate(() => document.documentElement.scrollWidth) <= w, `${w} px : la page ne déborde pas`);
  await ctx.close();
}
await nav.close();
if (echecs) { console.error(`${echecs} échec(s)`); process.exit(1); }
console.log("participation depuis 1965 : titre juste, tours nommés, dessin lisible et accessible");
