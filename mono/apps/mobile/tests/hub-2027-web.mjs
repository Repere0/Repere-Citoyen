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
  /* Les candidatures déclarées (ADR 0038) : même ligne pour tous, ordre refait ici, sources cliquables, rien d'autre. */
  const lignes = await page.getByTestId("candidat-declare").evaluateAll(l => l.map(e => ({ t: e.innerText.split("\n").filter(Boolean), h: Math.round(e.getBoundingClientRect().height), img: e.querySelectorAll("img").length, c: [...e.querySelectorAll("*")].filter(x => x.children.length === 0).map(x => getComputedStyle(x).color).join() })));
  ok(lignes.length >= 20 && lignes.every(l => /^(Déclaration : \d|Date non établie$)/.test(l.t[1]) && /^(Se présente sous l'étiquette : |Aucune étiquette indiquée$)/.test(l.t[2]) && /^Source : .+ \d{4} ↗$/.test(l.t.at(-1)) && l.img === 0), `${t} : ${lignes.length} candidatures, la même ligne pour toutes`);
  ok(new Set(lignes.filter(l => l.t.length === 4).map(l => l.c)).size === 1, `${t} : aucune couleur propre à une ligne`);
  const M = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"], iso = x => { const [, j, m, a] = /(\d+)(?:er)? (\S+) (\d{4})/.exec(x); return a * 10000 + M.indexOf(m) * 100 + +j; };
  const datees = lignes.filter(l => /^Décl/.test(l.t[1])).map(l => iso(l.t[1])), k = lignes.findIndex(l => /^Date non/.test(l.t[1]));
  ok(datees.every((d, i) => !i || datees[i - 1] <= d) && k === datees.length, `${t} : par date, puis les dates non établies`);
  const bandeau = await page.getByTestId("candidats-bandeau").innerText();
  ok(/Liste non officielle — déclarations publiques\. Liste officielle attendue mars 2027\./.test(bandeau) && await page.getByTestId("candidats-retard").count() === 0, `${t} : le bandeau, sans alerte de retard`);
  ok(!/au profit|soutien|rallie/i.test((await page.getByTestId("candidat-retire").allInnerTexts()).join()) && await page.getByTestId("candidat-retire").count() >= 3, `${t} : les retraits à part, sans dire au profit de qui`);
  if (CAP) await page.screenshot({ path: `${CAP}/declares-${w}.png`, fullPage: true });
  await page.clock.setFixedTime(new Date("2027-01-06T10:00:00+01:00")); await a("/candidats");
  ok(await page.getByTestId("candidats-retard").count() === 1, `${t} : douze jours sans relecture, la page le dit`);
  await page.clock.setFixedTime(new Date("2026-12-26T10:00:00+01:00"));
  await vider(); liste = [ligne(1, { parti: "PARTI-X", siteCampagne: "https://campagne.exemple" }), ligne(2)]; await a("/candidats");
  const c = await page.getByTestId("candidats").innerText();
  ok(await page.getByTestId("candidat-officiel").count() === 2 && /599 parrainages validés/.test(c) && !/PARTI-X|campagne\.exemple/.test(c), `${t} : liste officielle d'essai, sans parti ni site de campagne`);
  ok(/Candidats officiels \(Conseil constitutionnel\)/.test(c) && await page.getByTestId("candidat-declare").count() === 0, `${t} : la page devient officielle, les déclarations se retirent`);
  await page.getByTestId("voir-declarations").click(); ok(await page.getByTestId("candidat-declare").count() >= 20, `${t} : « Voir les déclarations initiales »`);
  if (CAP) await page.screenshot({ path: `${CAP}/candidats-${w}.png` });
  await vider(); liste = [ligne(1), ligne(2, { statut: "declare" })]; await a("/candidats");
  ok(await page.getByTestId("candidat-officiel").count() === 0, `${t} : une ligne non officielle retire toute la liste officielle`);
  await a("/presidentielles-passees");
  /* 29/12/2026 : onze colonnes à toucher remplacent les onze volets ; le chiffre de tête suit l'élection touchée. */
  ok(await page.locator("[data-testid^=annee-]").count() === 11 && /72,0\s%/.test(await page.getByTestId("chiffre-participation").innerText()), `${t} : onze élections à toucher, 2022 en tête d'emblée`);
  await page.getByTestId("annee-1974").click(); await page.waitForTimeout(150);
  ok(/87,3\s%[\s\S]*1974/.test(await page.getByTestId("chiffre-participation").innerText()), `${t} : 1974 touchée, 87,3 % en tête`);
  const tours = await page.locator("[data-testid=tableau-participation] [role=cell]").count();
  ok(tours === 22, `${t} : vingt-deux tours depuis 1965 (${tours})`); if (CAP) await page.screenshot({ path: `${CAP}/passees-${w}.png` });
  await page.clock.setFixedTime(new Date("2027-05-02T10:00:00+02:00")); await a("/presidentielle-2027");
  ok(await page.getByTestId("hub-dates").count() === 0, `${t} : après le scrutin, plus de dates en tête`);
  ok(erreurs.length === 0, `${t} : aucune erreur JavaScript ${erreurs[0] || ""}`); await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "hub 2027 : zéro échec"); process.exit(echecs ? 1 : 0);
