/* LE PARCOURS PRÉSIDENTIELLE 2027 (porteur, 02/01/2027, ADR 0050) : six étapes toutes ouvertes, un ordre selon le point d'entrée, une reprise à l'étape
 * en cours. Rien n'est écrit avant le choix ; ni date, ni réponse, ni résultat ; effacé dans Réglages.
 * Usage : node apps/mobile/tests/parcours-2027-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
const ETAPES = ["election", "voter", "institutions", "verifier", "agir", "campagne"];
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const [w, h, mode] of [[360, 640, "clair"], [390, 844, "sombre"], [1440, 900, "clair"]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  const page = await ctx.newPage(), t = `${w} px`, erreurs = []; page.on("pageerror", e => erreurs.push(e.message)); page.setDefaultTimeout(6000);
  const ouvrir = async () => { await page.goto(BASE + "/presidentielle-2027", { waitUntil: "networkidle" }); await page.getByTestId("parcours-2027").waitFor(); await page.waitForTimeout(400); };
  const garde = () => page.evaluate(() => JSON.parse(localStorage.getItem("repere.profil") || "{}").progression2027 ?? null);
  const rang = () => page.getByTestId("etape-rang").innerText(), photo = async n => { if (CAP) await page.screenshot({ path: `${CAP}/parcours-${w}-${n}.png`, fullPage: true }); };
  const liste = () => page.locator('[data-testid^="etape-ligne-"]').evaluateAll(l => l.map(e => e.getAttribute("data-testid").slice(12)));
  /* Au téléphone, la liste se replie sous l'étape ouverte : un geste de plus. */
  const ligne = async c => { if (!await page.getByTestId(`etape-ligne-${c}`).count()) await page.getByTestId("parcours-liste").getByRole("button").first().click(); await page.getByTestId(`etape-ligne-${c}`).click(); };
  const haut = () => page.evaluate(() => Math.max(...[...document.querySelectorAll('[role="main"]')].map(e => e.scrollHeight)));
  try {
    await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.evaluate(m => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, animationsReduites: true, mode: m })), mode);
    await ouvrir(); await photo("depart");
    ok(await garde() === null && (await liste()).join() === ETAPES.join(), `${t} : ouvrir la page n'écrit rien, les six étapes sont là`);
    /* Toutes accessibles, sans avoir choisi, et sans rien écrire. */
    const lus = [];
    for (const c of ETAPES) { await ligne(c); await page.waitForTimeout(200); await page.getByTestId(`hub-${c}`).waitFor();
      for (let b = page.getByTestId(`hub-${c}`).locator('[aria-expanded="false"]'), k = 0; k < 30 && await b.count(); k++) await b.first().click();
      lus.push((await page.getByTestId(`hub-${c}`).innerText()).replace(/\u00a0/g, " ")); ok(new RegExp(`Étape ${ETAPES.indexOf(c) + 1} sur 6`).test(await rang()), `${t} : étape « ${c} » ouverte, ${await rang()}`);
      ok(await page.getByTestId("quiz-de-page").count() === 1, `${t} : « ${c} » a ses trois questions`); await photo(c); }
    ok(await garde() === null, `${t} : lire sans choisir un point de départ n'écrit rien`);
    ok(/Défense[\s\S]*École[\s\S]*Environnement[\s\S]*Impôts[\s\S]*Santé[\s\S]*Sécurité[\s\S]*Transports/.test(lus[4]) && (lus[4].match(/Le président :/g) || []).length === 7 && (lus[4].match(/Le Parlement :/g) || []).length === 7 && (lus[4].match(/L'Union européenne :/g) || []).length === 7 && (lus[4].match(/Votre commune/g) || []).length >= 7, `${t} : sept domaines par ordre alphabétique, quatre niveaux pour chacun`);
    /* Le point d'entrée change l'ordre, pas le contenu. */
    await ouvrir(); await page.getByTestId("entree-voter").click(); await page.waitForTimeout(300);
    if (w < 1024) { if (w === 390) ok(await haut() <= 1600, `${t} : en cours de parcours, la page reste courte (${await haut()} px)`); await photo("en-cours"); await page.getByTestId("parcours-liste").getByRole("button").first().click(); }
    const ordre = await liste();
    ok(ordre[0] === "voter" && [...ordre].sort().join() === [...ETAPES].sort().join(), `${t} : « Je veux voter » commence par le vote, et garde les six étapes (${ordre.join(", ")})`);
    ok(JSON.stringify(await garde()) === '{"entree":"voter","vues":[]}', `${t} : gardé : le point d'entrée, rien d'autre (${JSON.stringify(await garde())})`);
    await page.getByTestId("etape-suivante").click(); await page.waitForTimeout(300);
    ok(/Étape 2 sur 6/.test(await rang()) && (await garde()).vues.join() === "voter", `${t} : « Étape suivante » note l'étape vue`);
    ok(await page.evaluate(() => document.activeElement?.getAttribute("data-testid") === "etape-titre"), `${t} : le focus suit le titre de l'étape`);
    await ouvrir(); ok(/Étape 2 sur 6/.test(await rang()) && await page.getByTestId("entree-voter").count() === 0, `${t} : au retour, on reprend à l'étape en cours`);
    await photo("reprise");
    for (let i = 2; i <= 6; i++) { await page.getByTestId("etape-suivante").click(); await page.waitForTimeout(200); }
    const fin = await page.getByTestId("parcours-2027").innerText(), g = await garde();
    ok(await page.getByTestId("parcours-fini").count() === 1 && g.vues.length === 6, `${t} : les six étapes vues, la page le dit`);
    ok(Object.keys(g).sort().join() === "entree,vues" && !/%|score|bravo|félicitations|badge|série|jour restant/i.test(fin), `${t} : ni date, ni pourcentage, ni félicitations`);
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${t} : rien ne déborde`); await photo("fin");
    await page.goto(BASE + "/reglages", { waitUntil: "networkidle" }); await page.getByTestId("effacer-progression-2027").click(); await page.waitForTimeout(300);
    ok(await garde() === null && await page.getByTestId("effacer-progression-2027").count() === 0, `${t} : effacé dans Réglages, et le bouton disparaît`);
    ok(await page.evaluate(() => Object.keys(localStorage).every(k => k === "repere.profil" || k === "repere.departement")), `${t} : aucune autre clé (invariant 2)`);
  } catch (e) { ok(false, `${t} : ${String(e.message).split("\n")[0]}`); }
  ok(erreurs.length === 0, `${t} : aucune erreur JavaScript ${erreurs[0] || ""}`); await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "parcours 2027 : zéro échec"); process.exit(echecs ? 1 : 0);
