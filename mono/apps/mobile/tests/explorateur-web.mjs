/* EXPLORATEUR (porteur, 09/12/2026, lot 3 de la V2) : ouvert depuis la barre latérale (ordinateur) et « Aller plus loin »
 * (téléphone) ; comptes publiés exercice par exercice, médiane d'Île-de-France pour les dépenses totales seulement ;
 * recherche par mots-clés dans les délibérations et les scrutins, filtres année et thème, extraits avec un lien.
 * Usage : node apps/mobile/tests/explorateur-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
/* V10.1 P1-4 (15/12/2026) : la médiane de la strate de Melun (20 000 à 49 999 habitants) ; la médiane brute de la région
   (1 500, 1 600, 1 650) n'est plus un point de comparaison et ne doit pas s'afficher. */
const strate = m => ({ "20000-49999": { mediane: m, n: 131, total: 131 } });
const AGREGATS = { v: 1, regions: { "11": { nom: "Île-de-France", exercices: { "2021": { mediane: 1500, n: 1200, total: 1265, strates: strate(1595) }, "2024": { mediane: 1600, n: 1210, total: 1265, strates: strate(1855) }, "2025": { mediane: 1650, n: 1215, total: 1265, strates: strate(1891) } } } } };
const DELIB = { v: 1, maj: "2026-12-09", source: { producteur: "Test", schema: "scdl" }, decisions: [
  { id: "d1", insee: "77288", date: "2025-03-10", numero: "2025-01", sujet: "Vote du budget primitif de la commune pour 2025", matiere: null, lien_source: "https://exemple.fr/acte.pdf", jeu: null },
  { id: "d2", insee: "77288", date: "2024-06-02", numero: "2024-40", sujet: "Modification du plan local d'urbanisme", matiere: null, lien_source: null, jeu: null },
  { id: "d3", insee: "77001", date: "2025-01-01", numero: "x", sujet: "Budget d'une autre commune", matiere: null, lien_source: null, jeu: null }] };
const SCRUTINS = { scrutins: [{ n: "4012", d: "2025-02-01", t: "Projet de loi de finances pour 2025 (budget de l'État)" }] };
const navigateur = await chromium.launch();
for (const [nom, vue] of [["mobile", { width: 390, height: 844 }], ["ordinateur", { width: 1440, height: 900 }]]) {
  const ctx = await navigateur.newContext({ viewport: vue, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const json = o => r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(o) });
  await ctx.route(/\/data\/agregats-regionaux\.json/, json(AGREGATS));
  await ctx.route(/\/data\/deliberations\/77\.json/, json(DELIB));
  await ctx.route(/\/data\/scrutins\.json/, json(SCRUTINS));
  const page = await ctx.newPage();
  const erreurs = []; page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
  await page.goto(BASE + "/chez-vous", { waitUntil: "networkidle" }); await page.waitForTimeout(2000);
  if (nom === "ordinateur") {
    /* 28/12/2026 (porteur) : « Budget » a pris sa place dans la barre ; l'Explorateur s'ouvre par les échelons (le logo). */
    const noms = await page.locator("[data-testid^='barre-']").evaluateAll(l => l.map(e => e.getAttribute("aria-label")));
    verifier(!noms.includes("Explorer les données") && noms.indexOf("Budget") === noms.indexOf("Ma commune") + 1, `ordinateur : « Budget » après « Ma commune », l'Explorateur hors de la barre (${noms.join(", ")})`);
    await page.getByTestId("barre-logo").click(); await page.waitForTimeout(500);
    await page.getByTestId("hub-explorer").focus(); await page.keyboard.press("Enter");
  } else {
    /* 10/12/2026 (porteur, P1) : « Comparer », sur la carte du chiffre, dans le premier écran (au-dessus de la barre). */
    const b = await page.getByTestId("acces-explorateur").boundingBox();
    verifier(!!b && b.y + b.height <= 777, `mobile : « Comparer » visible dans le premier écran (bas à ${b ? Math.round(b.y + b.height) : "?"} px)`);
    await page.getByTestId("acces-explorateur").click();
  }
  await page.waitForTimeout(2500);
  verifier(/\/explorer$/.test(page.url()), `${nom} : le menu ouvre l'Explorateur (${page.url()})`);
  const ans = await page.getByTestId("explorer-annee").allInnerTexts();
  verifier(ans.length >= 2 && ans.every(t => /^20\d\d/.test(t)), `${nom} : un exercice publié par ligne (${ans.map(t => t.split("\n")[0]).join(", ")})`);
  verifier(ans.every(t => /médiane de sa strate/.test(t)) && ans.some(t => /1\s?891/.test(t)) && !ans.some(t => /1\s?650/.test(t)), `${nom} : la médiane de SA strate en regard (1 891 en 2025), jamais la médiane brute (1 650)`);
  const phraseExp = await page.getByTestId("explorer-phrase").innerText().catch(() => "");
  verifier(/médiane des communes de sa taille/.test(phraseExp) && /comparaison factuelle/.test(phraseExp), `${nom} : la phrase de comparaison, celle de Finances (strate, calcul annoncé)`);
  await page.getByRole("button", { name: "Encours de dette" }).click(); await page.waitForTimeout(300);
  const dette = await page.getByTestId("explorer-budget").innerText();
  verifier(!/strate \d/.test(dette) && /n'est calculée que pour les dépenses totales/.test(dette), `${nom} : pas de médiane inventée pour la dette`);
  await page.getByTestId("explorer-saisie").fill("budget"); await page.waitForTimeout(1500);
  let res = await page.getByTestId("explorer-resultat").allInnerTexts();
  verifier(res.length === 2 && /^Délibération · 10 mars 2025/.test(res[0]) && /^Scrutin public/.test(res[1]), `${nom} : délibération de la commune et vote, du plus récent au plus ancien (${res.map(t => t.split("\n")[0]).join(" | ")})`);
  verifier(!res.some(t => /autre commune/.test(t)), `${nom} : jamais les délibérations d'une autre commune`);
  verifier(/Voir l'acte/.test(res[0]) && /Voir le scrutin/.test(res[1]), `${nom} : chaque extrait porte un lien vers la source`);
  await page.getByRole("button", { name: "2024", exact: true }).click(); await page.waitForTimeout(300);
  verifier(/^Aucune délibération ni aucun vote ne contient « budget » en 2024/.test(await page.getByTestId("explorer-compte").innerText()), `${nom} : le filtre d'année, et une phrase vraie quand rien ne correspond`);
  await page.getByRole("button", { name: "Toutes", exact: true }).click();
  await page.getByTestId("explorer-saisie").fill("plan"); await page.getByRole("button", { name: "Urbanisme", exact: true }).click(); await page.waitForTimeout(300);
  res = await page.getByTestId("explorer-resultat").allInnerTexts();
  verifier(res.length === 1 && /plan local/.test(res[0]), `${nom} : le filtre de thème`);
  await page.screenshot({ path: `/tmp/explorer-${nom}.png`, fullPage: true });
  verifier(!erreurs.length, `${nom} : aucune erreur de page (${erreurs.join(" | ")})`);
  await ctx.close();
}

/* P0 (porteur, 10/12/2026) : « budget » ne trouvait rien à Paris. Mesuré sur les données publiées (essai-recherche.yml) :
 * Paris ne publie aucune délibération au schéma SCDL, et aucun des 10 381 intitulés de scrutins ne dit « budget »
 * (l'Assemblée écrit « loi de finances »). Ici, au format réel : Paris trouve au moins 5 votes par l'équivalence écrite et
 * dit que ses délibérations ne sont pas publiées ; une commune qui publie trouve ses délibérations. */
{
  const INDEX = { v: 2, scrutins: [1, 2, 3, 4, 5, 6].map(i => ({ n: String(5000 + i), d: `2025-1${i % 3}-0${i}`, t: `l'amendement n° ${i} à l'article ${i} du projet de loi de finances pour 2026 (première lecture)` }))
    .concat([{ n: "5100", d: "2025-12-01", t: "la motion de censure" }]) };
  const DELIB93 = { v: 1, maj: "2026-12-09", source: { producteur: "Test", schema: "scdl" }, decisions: [1, 2, 3, 4, 5].map(i => ({ id: "p" + i, insee: "93061", date: `2024-0${i}-10`, numero: "x" + i, sujet: `Décision modificative budgétaire n° ${i} du budget principal`, matiere: null, lien_source: null, jeu: null })) };
  for (const [code, dep, attendu] of [["75056", "75", "paris"], ["93061", "93", "pre"]]) {
    const ctx = await navigateur.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    await ctx.addInitScript(([d, c]) => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d, c })); }, [dep, code]);
    await ctx.route(/\/data\/scrutins-index\.json/, r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(INDEX) }));
    await ctx.route(/\/data\/deliberations\/\d+\.json/, r => dep === "93" ? r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(DELIB93) }) : r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ v: 1, decisions: [] }) }));
    const page = await ctx.newPage();
    await page.goto(BASE + "/explorer", { waitUntil: "networkidle" }); await page.waitForTimeout(3000);
    await page.getByTestId("explorer-saisie").fill("budget"); await page.waitForTimeout(2000);
    const res = await page.getByTestId("explorer-resultat").allInnerTexts();
    if (attendu === "paris") {
      verifier(res.length >= 5 && res.every(t => /^Scrutin public/.test(t)), `Paris : « budget » trouve au moins 5 votes (${res.length})`);
      verifier(/Paris ne sont pas encore publiées en données ouvertes/.test(await page.getByTestId("explorer-sans-deliberations").innerText().catch(() => "")), "Paris : dit que ses délibérations ne sont pas publiées");
      verifier(/cherche aussi « finances »/.test(await page.getByTestId("explorer-equivalence").innerText().catch(() => "")), "Paris : l'équivalence « finances » est dite");
    } else {
      verifier(res.filter(t => /^Délibération/.test(t)).length >= 5, `Le Pré-Saint-Gervais : « budget » trouve ses 5 délibérations (${res.length} résultats)`);
      verifier(await page.getByTestId("explorer-sans-deliberations").count() === 0, "Le Pré-Saint-Gervais : pas de phrase d'absence");
    }
    await ctx.close();
  }
}
await navigateur.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
