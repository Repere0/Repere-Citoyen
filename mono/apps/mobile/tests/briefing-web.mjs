/* BRIEFING DE LA SEMAINE (porteur, 09/12/2026, lot 2 de la V2) : l'écran « Cette semaine », ouvert depuis le Calendrier.
 * Fichiers simulés aux dates de la semaine (heure de Paris) : 4 votes récents, une délibération de Melun, un budget du
 * fil, un vote trop ancien. La règle fixe garde 5 éléments, dont la délibération et le budget, et elle est écrite.
 * Sans rien de récent : une phrase vraie, aucune liste vide (invariant 5).
 * Usage : node apps/mobile/tests/briefing-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const jour = n => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() - n * 864e5));
const SCRUTINS = { scrutins: [1, 2, 3, 4].map(n => ({ n: String(4000 + n), d: jour(n % 2), t: `Scrutin public numéro ${n} sur le projet de loi` })).concat([{ n: "3990", d: jour(9), t: "Scrutin ancien" }]) };
const EVENEMENTS = { r: [{ id: "budget-test", d: jour(3), t: "Le budget primitif du département est voté" }] };
const DELIB = { v: 1, maj: jour(0), source: { producteur: "Test", schema: "scdl" }, decisions: [{ id: "d1", insee: "77288", date: jour(2), numero: "2026-120", sujet: "Approbation du plan local d'urbanisme", matiere: null, lien_source: null, jeu: null }] };
const navigateur = await chromium.launch();
for (const avec of [true, false]) {
  const ctx = await navigateur.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const json = o => r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(o) });
  await ctx.route(/\/data\/scrutins\.json/, avec ? json(SCRUTINS) : json({ scrutins: [] }));
  await ctx.route(/\/data\/evenements\.json/, avec ? json(EVENEMENTS) : json({ r: [] }));
  await ctx.route(/\/data\/deliberations\/77\.json/, avec ? json(DELIB) : r => r.fulfill({ status: 404, body: "" }));
  const page = await ctx.newPage();
  const erreurs = []; page.on("pageerror", e => erreurs.push(String(e.message || e).slice(0, 160)));
  if (avec) {
    await page.goto(BASE + "/a-venir", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
    await page.getByTestId("lien-semaine").click(); await page.waitForTimeout(2500);
    verifier(/\/semaine$/.test(page.url()), `le Calendrier ouvre « Cette semaine » (${page.url()})`);
  } else {
    await page.goto(BASE + "/semaine", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  }
  const el = page.getByTestId("briefing-element");
  const n = await el.count();
  const textes = await el.allInnerTexts();
  const phrase = await page.getByTestId("briefing-phrase").innerText().catch(() => "");
  if (avec) {
    verifier(n === 5, `5 éléments au plus (${n})`);
    verifier(textes.some(t => /^Délibération/.test(t) && /plan local d'urbanisme/.test(t)), "la délibération de la commune a sa place malgré 4 votes plus récents");
    verifier(textes.some(t => /^Budget/.test(t)), "le budget du fil a sa place");
    verifier(!textes.some(t => /Scrutin ancien/.test(t)), "rien d'avant les 7 derniers jours");
    verifier(textes.every(t => /\d{1,2}(er)? [a-zéû]+ 20\d\d/.test(t)), "chaque élément porte sa date en toutes lettres");
    verifier(/Rien n'est classé par importance/.test(await page.getByTestId("briefing-regle").innerText()), "la règle est écrite à l'écran");
    verifier(phrase === "5 publications ces 7 derniers jours.", `phrase de tête (${phrase})`);
    await page.screenshot({ path: "/tmp/briefing.png" });
  } else {
    verifier(n === 0 && /^Rien n'a été publié ces 7 derniers jours/.test(phrase), `sans rien de récent : une phrase vraie, aucune liste (${phrase})`);
  }
  verifier(!erreurs.length, `aucune erreur de page (${erreurs.join(" | ")})`);
  await ctx.close();
}
await navigateur.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
