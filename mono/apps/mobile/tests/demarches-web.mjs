/* LES DÉMARCHES DE L'ÉTAT À L'ÉCRAN (22/12/2026). La donnée est servie par le test (45 démarches d'essai), jamais publiée.
 * Le fichier n'est demandé qu'à l'ouverture de l'écran ; recherche, public visé, suite ; absence dite en toutes lettres.
 * Usage : node apps/mobile/tests/demarches-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const demarches = Array.from({ length: 45 }, (_, i) => ({ id: String(i + 1), nom: `ESSAI Démarche ${String(i + 1).padStart(2, "0")}`, domaine: "Justice", usagers: [i % 3 ? "Particulier" : "Entreprise"], statut: i % 2 ? "Oui" : "Partiel", fc: i % 2 === 0, url: `https://essai-${i}.gouv.fr` }));
demarches[44].nom = "ESSAI Passeport pour un enfant, avec un intitulé assez long pour passer sur plusieurs lignes au téléphone";
const releve = { v: 1, genere_le: "2026-12-22", edition: "octobre 2026", source: { producteur: "DINUM (ESSAI)", jeu: "Vos démarches essentielles", licence: "Licence Ouverte 2.0", url: "https://www.data.gouv.fr/", maj: "2026-10-20" }, demarches };
const nav = await chromium.launch();
for (const [w, h, present] of [[390, 844, true], [1440, 900, true], [390, 844, false]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  let demandes = 0;
  await ctx.route("**/demarches-etat.json", r => { demandes++; return present ? r.fulfill({ json: releve }) : r.fulfill({ status: 404, body: "" }); });
  const page = await ctx.newPage(), t = `${w} px`;
  const scripts = []; page.on("response", async r => { if (/\.js(\?|$)/.test(r.url())) scripts.push(await r.text().catch(() => "")); });
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(500);
  ok(scripts.length > 0 && !scripts.some(x => x.includes("demarches-recherche")), `${t} : l'accueil ne charge pas le code de l'écran (${scripts.length} script(s))`);
  ok(demandes === 0, `${t} : l'accueil ne télécharge pas la liste (${demandes} demande)`);
  await page.goto(BASE + "/outils", { waitUntil: "networkidle" }); await page.waitForTimeout(700);
  ok(demandes === 0, `${t} : ouvrir Outils ne télécharge pas la liste (${demandes} demande)`);
  if (!present) {
    await page.goto(BASE + "/demarches", { waitUntil: "networkidle" });
    ok(await page.getByText("La liste des démarches n'est pas encore sur cet appareil.").isVisible({ timeout: 12000 }).catch(() => false) || await page.getByText("La liste des démarches n'est pas encore sur cet appareil.").waitFor({ timeout: 12000 }).then(() => true, () => false), "liste absente : une phrase vraie et un lien, pas une page vide");
    await ctx.close(); continue;
  }
  await page.getByLabel("Rechercher un service public").fill("passeport"); await page.waitForTimeout(300);
  ok(/Démarches de l'État.*DINUM/is.test(await page.getByTestId(w < 1024 ? "vers-demarches" : "bloc-demarches").innerText()) && await page.getByTestId("vers-demarches").evaluate(e => !e.closest('[data-testid^="section-"]')), `${t} : bloc DINUM nommé, à part de la sélection de Repère`);
  await page.getByTestId("vers-demarches").click(); await page.waitForTimeout(1200);
  ok(/\/demarches\?q=passeport/.test(page.url()) && await page.getByTestId("demarche").count() === 1, `${t} : le mot tapé dans Outils suit le lecteur`);
  await page.getByTestId("demarches-recherche").fill(""); await page.waitForTimeout(300);
  ok(await page.getByTestId("demarche").count() === 15, `${t} : 15 démarches d'abord`);
  await page.getByTestId("demarches-suite").click(); await page.waitForTimeout(300);
  await page.getByTestId("demarches-suite").click(); await page.waitForTimeout(300);
  ok(await page.getByTestId("demarche").count() === 45 && await page.getByTestId("demarches-suite").count() === 0, `${t} : la suite montre tout, puis disparaît`);
  await page.getByRole("tab", { name: "Pros, assos" }).click(); await page.waitForTimeout(300);
  ok(/^15 démarches/.test(await page.getByTestId("demarches-compte").innerText()), `${t} : « Pros, assos » garde les 15 démarches concernées`);
  await page.getByTestId("demarches-recherche").fill("zzz"); await page.waitForTimeout(300);
  ok(await page.getByText(/Aucune démarche ne correspond à « zzz »/).count() === 1, `${t} : aucun résultat, dit en toutes lettres`);
  await page.getByTestId("demarches-recherche").fill(""); await page.getByRole("tab", { name: "Toutes" }).click(); await page.waitForTimeout(300);
  const m = await page.evaluate(() => { const L = [...document.querySelectorAll('[data-testid="demarche"]')]; return { bas: Math.min(...L.map(e => e.getBoundingClientRect().height)), coupe: L.flatMap(e => [...e.querySelectorAll("*")]).filter(e => !e.children.length && e.scrollWidth > e.clientWidth + 1 && e.clientWidth).length, large: document.documentElement.scrollWidth - innerWidth, premier: Math.round(L[0].getBoundingClientRect().top) }; });
  ok(m.bas >= 48 && !m.coupe && m.large <= 0, `${t} : cibles de 48 px au moins, aucun intitulé coupé, aucun débordement (${m.bas}, ${m.coupe}, ${m.large})`);
  ok(m.premier < h * 0.6, `${t} : la première démarche se voit sans défiler (${m.premier} px)`);
  const prov = await page.getByTestId("demarches-provenance").innerText();
  ok(/DINUM/.test(prov) && /Licence Ouverte 2\.0/.test(prov) && /mise à jour le 20 octobre 2026/.test(prov), `${t} : producteur, licence et date écrits en toutes lettres (« ${prov} »)`);
  const noms = await page.getByTestId("demarche").evaluateAll(L => L.map(e => e.innerText.split("\n")[0]));
  ok(JSON.stringify(noms) === JSON.stringify([...noms].sort((a, b) => a.localeCompare(b, "fr"))), `${t} : ordre alphabétique, aucun autre tri`);
  ok(!/satisfaction|usagers par an|recours|note \d|les plus/i.test(await page.locator("body").innerText()), `${t} : ni satisfaction, ni volume, ni « les plus utilisées »`);
  ok(/octobre 2026/.test(await page.locator("body").innerText()) && await page.getByRole("button", { name: /D'où vient cette information/ }).count() >= 1, `${t} : édition et source affichées`);
  if (CAP) await page.screenshot({ path: `${CAP}/demarches-${w}.png` });
  await ctx.close();
}
await nav.close();
console.log(echecs ? `\n${echecs} ECHEC(S)` : "\nRESULTAT : les démarches de l'État se cherchent et s'ouvrent");
process.exit(echecs ? 1 : 0);
