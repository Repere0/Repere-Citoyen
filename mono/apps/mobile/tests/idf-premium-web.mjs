/* BLOC « L'ÎLE-DE-FRANCE » SUR ORDINATEUR (porteur, 09/12/2026, 12 h 33). Écrit AVANT le code, à 1440 x 900, sans commune.
 *   - la carte n'étire plus ses voisines : « Qui décide » garde sa hauteur quand un département s'ouvre ;
 *   - aucune barre de défilement visible ; cinq communes, puis « Voir 24 communes de plus » (10/12/2026) ;
 *   - une recherche au-dessus de la liste (dans le département, ou dans toute l'Île-de-France) ;
 *   - des séparations de 1 px entre les communes.
 * Usage : node apps/mobile/tests/idf-premium-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3] || null;
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };
const nav = await chromium.launch();
for (const mode of ["clair", "sombre"]) {
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  await ctx.addInitScript(m => localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: m, animationsReduites: true, alertes: [] })), mode);
  const page = await ctx.newPage();
  const erreurs = []; page.on("pageerror", e => erreurs.push(e.message));
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(2000);
  const h = id => page.getByTestId(id).first().evaluate(e => Math.round(e.getBoundingClientRect().height));
  /* Les huit cases tiennent dans la carte, et leur nom entier se lit (rognées et « Hauts-de-… » le 09/12, après #98). */
  const cases = await page.evaluate(() => { const w = document.querySelector('[data-testid="widget-carte"]').getBoundingClientRect();
    return [...document.querySelectorAll('[data-testid^="dep-"]')].map(e => { const r = e.getBoundingClientRect(); const t = [...e.querySelectorAll("div")].filter(x => x.children.length === 0);
      return { dedans: r.left >= w.left && r.right <= w.right, coupe: t.some(x => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1), nom: e.innerText.replace(/\n/g, " ") }; }); });
  verifier(cases.length === 8 && cases.every(c => c.dedans), `${mode} : les huit départements tiennent dans la carte (${cases.filter(c => !c.dedans).map(c => c.nom).join(", ") || "tous"})`);
  verifier(cases.every(c => !c.coupe), `${mode} : aucun nom de département tronqué (${cases.filter(c => c.coupe).map(c => c.nom).join(", ") || "aucun"})`);
  /* Un nom ne se coupe qu'à un trait d'union (« Yveline / s » le 09/12, cases trop étroites). */
  const coupes = await page.evaluate(() => [...document.querySelectorAll('[data-testid^="dep-"]')].flatMap(e => {
    const t = [...e.querySelectorAll("div")].filter(x => x.children.length === 0)[1]; if (!t) return [];
    const r = document.createRange(); const lignes = []; let y = null, cur = "";
    for (const n of t.childNodes) { const s = n.textContent; for (let i = 0; i < s.length; i++) { r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (y !== null && b.top > y + 2) { lignes.push(cur); cur = ""; } y = b.top; cur += s[i]; } }
    lignes.push(cur); return lignes.slice(0, -1).map(l => l.replace(/\u200B/g, "")).filter(l => !l.endsWith("-")); }));
  verifier(coupes.length === 0, `${mode} : les noms ne se coupent qu'aux traits d'union (${coupes.join(", ") || "aucune coupe au milieu d'un mot"})`);
  const qdAvant = await h("widget-qui-decide");
  await page.getByTestId("dep-77").click(); await page.waitForTimeout(600);
  const qdApres = await h("widget-qui-decide"), carte = await h("widget-carte");
  verifier(Math.abs(qdApres - qdAvant) <= 1, `${mode} : « Qui décide » garde sa hauteur quand la Seine-et-Marne s'ouvre (${qdAvant} -> ${qdApres}, carte ${carte})`);
  const communes = page.getByTestId("idf-commune");
  verifier(await communes.count() === 5, `${mode} : cinq communes par défaut (${await communes.count()})`);
  /* 10/12/2026 (porteur : « jamais de barre de défilement dans une carte ») : plus de liste défilante, des paquets de 24. */
  const voir = page.getByTestId("idf-plus");
  verifier(await voir.count() === 1 && /Voir 24 communes de plus/.test(await voir.innerText()), `${mode} : un bouton « Voir 24 communes de plus »`);
  const barres = () => page.getByTestId("widget-carte").evaluate(w => [...w.querySelectorAll("*")].filter(e => {
    const s = getComputedStyle(e); return /auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1 && (e.offsetWidth - e.clientWidth > 0 || s.scrollbarWidth !== "none"); }).length);
  verifier(await barres() === 0, `${mode} : aucune barre de défilement visible avant « Voir »`);
  const seps = await communes.evaluateAll(es => es.slice(1).map(e => getComputedStyle(e).borderTopWidth));
  verifier(seps.length === 4 && seps.every(w => w === "1px"), `${mode} : séparations de 1 px entre les communes (${seps.join(", ")})`);
  await voir.click(); await page.waitForTimeout(600);
  verifier(await communes.count() === 29, `${mode} : « Voir » ajoute 24 communes (${await communes.count()})`);
  verifier(await barres() === 0 && await page.getByTestId("idf-defilement").count() === 0, `${mode} : aucune liste défilante dans la carte`);
  verifier(Math.abs(await h("widget-qui-decide") - qdAvant) <= 1, `${mode} : liste complète ouverte, « Qui décide » n'est toujours pas étiré`);
  const champ = page.getByTestId("idf-recherche");
  await champ.fill("melun"); await page.waitForTimeout(400);
  const res = await communes.allInnerTexts();
  verifier(res.length >= 1 && res.every(x => /melun/i.test(x)), `${mode} : la recherche « melun » trouve Melun (${res.join(", ")})`);
  await champ.fill("zzzz"); await page.waitForTimeout(300);
  verifier(await communes.count() === 0 && /aucune commune/i.test(await page.getByTestId("widget-carte").innerText()), `${mode} : sans résultat, une phrase le dit`);
  await page.getByTestId("dep-77").click(); await page.waitForTimeout(400);
  await champ.fill("montreuil"); await page.waitForTimeout(400);
  const tous = await communes.allInnerTexts();
  verifier(tous.some(x => /^Montreuil$/m.test(x)), `${mode} : sans département choisi, la recherche couvre toute l'Île-de-France (${tous.join(", ")})`);
  if (CAP) await page.screenshot({ path: `${CAP}/idf-${mode}.png` });
  await communes.filter({ hasText: /^Montreuil$/ }).first().click(); await page.waitForTimeout(1500);
  verifier(!(await page.getByTestId("widget-carte").count()) || /chez-vous|commune/.test(page.url()), `${mode} : choisir une commune l'ouvre`);
  verifier(erreurs.length === 0, `${mode} : aucune erreur JavaScript ${erreurs[0] || ""}`);
  await ctx.close();
}
await nav.close();
console.log(echecs ? `Île-de-France : ${echecs} échec(s)` : "Île-de-France : zéro échec");
process.exit(echecs ? 1 : 0);
