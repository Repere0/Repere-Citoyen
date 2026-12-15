/* « X DÉPUTÉS ONT VOTÉ » À L'ÉCRAN (V10.1 P0-2, décision du porteur du 15/12/2026). Téléphone et ordinateur :
 *   - scrutin ordinaire : le nombre de votants publié, puis l'effectif en exercice avec la date du fichier des groupes ;
 *   - jamais d'absents calculés (« n'ont pas pris part », « absents », la différence) : invariant 8 ;
 *   - motion de censure : la phrase ne s'écrit pas (seuls les « pour » sont recensés).
 * Usage : node apps/mobile/tests/votants-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const SOURCE = { producteur: "Assemblée nationale (essai)", producteur_affiche: "Assemblée nationale (essai)", licence: "Licence Ouverte 2.0", url: "https://exemple.invalid" };
const groupes = Object.fromEntries(Array.from({ length: 574 }, (_, i) => [`PA${i + 1}`, { groupe: i < 89 ? "EPR" : "RN", nom: `Député ${i + 1}` }]));
const s1 = { n: "10426", d: "2026-12-14", t: "l'ensemble du projet de loi de financement de la sécurité sociale pour 2027", ty: "scrutin public solennel",
  s: "l'Assemblée nationale a adopté", dec: { pour: "220", contre: "0", abstentions: "76" }, nv: "296", url: "https://exemple.invalid/10426", lot: 0 };
const s2 = { n: "10424", d: "2026-12-13", t: "La motion de censure déposée en application de l'article 49, alinéa 3, de la Constitution", ty: "motion de censure",
  s: "L'Assemblée nationale n'a pas adopté", dec: { pour: "166", contre: "0", abstentions: "0" }, nv: "166", url: "https://exemple.invalid/10424", lot: 0 };
const det = sc => ({ ...sc, u: sc.url, groupes: [] });
const index = { v: 1, source: SOURCE, total_source: 2, total_publics: 2, taille_lot: 100, scrutins: [s1, s2] };
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [plateforme, W, H, m] of [["téléphone", 390, 844, true], ["ordinateur", 1440, 900, false]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: m, hasTouch: m, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })));
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/deputes-groupes.json", r => r.fulfill({ json: { v: 1, genere_le: "2026-12-15", source: SOURCE, groupes } }));
  await ctx.route("**/scrutins-index.json", r => r.fulfill({ json: index }));
  await ctx.route("**/scrutins-details/0000.json", r => r.fulfill({ json: { v: 1, source: SOURCE, scrutins: [det(s1), det(s2)] } }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/scrutins", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const cartes = page.locator('[aria-label^="Scrutin n°"]');
  for (const [n, attendu] of [["10426", true], ["10424", false]]) {
    /* Sur ordinateur, la fiche remplace la liste : « Tous les votes » d'abord. */
    if (!(await cartes.filter({ hasText: n }).first().isVisible().catch(() => false))) { await page.getByText("Tous les votes").first().click().catch(() => {}); await page.waitForTimeout(800); }
    await cartes.filter({ hasText: n }).first().click().catch(() => {}); await page.waitForTimeout(1500);
    const v = page.getByTestId("votants-scrutin");
    const t = await v.count() ? (await v.first().innerText()).replace(/\s+/g, " ") : "";
    if (attendu) verifier(t === "296 députés ont voté. L'Assemblée compte 574 députés en exercice au 15 décembre 2026.", `${plateforme}, n° ${n} : votants et effectif daté (« ${t} »)`);
    else verifier(t === "", `${plateforme}, n° ${n} (motion de censure) : aucune phrase de votants (« ${t} »)`);
    const tout = (await page.locator("body").innerText()).replace(/\s+/g, " ");
    verifier(!/n'ont pas pris part|absents?\b|non-votants|\b278\b/.test(tout), `${plateforme}, n° ${n} : aucun absent calculé`);
  }
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("votants : zéro échec");
