/* LE HUB PRÉSIDENTIELLE 2027 ET LA PAGE DES CANDIDATS (porteur, 25/12/2026).
 * Usage : node apps/mobile/tests/hub-2027-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const ligne = (i, plus = {}) => ({ id: "essai-" + i, prenom: "Essai", nom: "Fictif " + i, parrainages: 600 - i, url: "https://www.conseil-constitutionnel.fr/essai", statut: "officiel", ...plus });
const nav = await chromium.launch();
for (const [w, h] of [[360, 780], [390, 844], [1440, 900]]) {
  let liste = [];
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })));
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/presidentielle-2027/candidats.json*", r => r.fulfill({ json: { candidats: liste } }));
  const page = await ctx.newPage(), t = `${w} px`, erreurs = []; page.on("pageerror", e => erreurs.push(e.message));
  await page.clock.setFixedTime(new Date("2026-12-26T10:00:00+01:00"));
  /* L'application garde la dernière publication lue (IndexedDB) : vidée entre deux listes d'essai. */
  const vider = () => page.evaluate(async () => { for (const d of await indexedDB.databases()) await new Promise(r => { const q = indexedDB.deleteDatabase(d.name); q.onsuccess = q.onerror = q.onblocked = r; }); });
  const a = async u => { await page.goto(BASE + u, { waitUntil: "networkidle" }); await page.waitForTimeout(900); };
  await a("/presidentielle-2027");
  ok(/11 avril 2027[\s\S]*25 avril 2027/.test(await page.getByTestId("hub-dates").innerText()), `${t} : les deux dates en tête`);
  for (const [o, attendu] of [["Élection", /Pourquoi deux tours/], ["Voter", /5 mars 2027[\s\S]*À l'étranger[\s\S]*procuration/], ["Pouvoirs", /Conseil constitutionnel/], ["Vérifier", /ministère de l'Intérieur/]]) {
    await page.getByRole("tab", { name: o, exact: true }).click(); await page.waitForTimeout(300);
    ok(await page.getByRole("tab").evaluateAll(l => l.every(e => e.getBoundingClientRect().height <= 60 && e.scrollWidth <= e.clientWidth + 1)) && await page.getByRole("tab", { name: o, exact: true }).evaluate(e => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size <= 2; }), `${t} : l'onglet « ${o} » tient sur une ligne`);
    ok(attendu.test(await page.locator('[data-testid^="hub-"]:not([data-testid="hub-dates"])').innerText()), `${t} : partie « ${o} »`);
    if (CAP) await page.screenshot({ path: `${CAP}/hub-${o}-${w}.png`, fullPage: true });
  }
  await page.getByTestId("vers-candidats").click(); await page.waitForTimeout(900);
  ok(/Liste officielle non encore publiée\.[\s\S]*attendu mars 2027/.test(await page.getByTestId("candidats").innerText()) && await page.getByTestId("candidat-officiel").count() === 0, `${t} : avant la liste, la page le dit et ne nomme personne`);
  await vider(); liste = [ligne(1, { parti: "PARTI-X", siteCampagne: "https://campagne.exemple" }), ligne(2)]; await a("/candidats");
  const c = await page.getByTestId("candidats").innerText();
  ok(await page.getByTestId("candidat-officiel").count() === 2 && /599 parrainages validés/.test(c) && !/PARTI-X|campagne\.exemple/.test(c), `${t} : liste officielle d'essai, sans parti ni site de campagne`);
  if (CAP) await page.screenshot({ path: `${CAP}/candidats-${w}.png` });
  await vider(); liste = [ligne(1), ligne(2, { statut: "declare" })]; await a("/candidats");
  ok(await page.getByTestId("candidat-officiel").count() === 0, `${t} : une ligne non officielle retire toute la liste`);
  await page.clock.setFixedTime(new Date("2027-05-02T10:00:00+02:00")); await a("/presidentielle-2027");
  ok(await page.getByTestId("hub-dates").count() === 0, `${t} : après le scrutin, plus de dates en tête`);
  ok(erreurs.length === 0, `${t} : aucune erreur JavaScript ${erreurs[0] || ""}`); await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "hub 2027 : zéro échec"); process.exit(echecs ? 1 : 0);
