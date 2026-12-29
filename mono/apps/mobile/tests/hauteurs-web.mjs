/* UN PLAFOND PAR PAGE (porteur, 25/12/2026) : un bloc ajouté au bas d'une page l'allonge sans qu'on le voie. Chaque page a son plafond, mesuré à 390 x 844,
 * réglages d'origine ; « Voir aussi » a le sien. La page des élus, une longue liste, n'est mesurée que jusqu'à sa liste. Usage : node apps/mobile/tests/hauteurs-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
import { fichiers, LISTE, MAT } from "./fixtures/senat-travaux.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0; const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const BLOC = 220;
/* [adresse, plafond en px]. Mesuré le 25/12/2026 : Outils 1 418, Finances 1 881, Qui décide 1 923, Procédure 953, Sénateur 1 861, Calendrier 979 ; les
   autres tiennent dans l'écran. Relever un plafond se décide avec le porteur. */
const PAGES = [["/scrutins", 1688], ["/a-venir", 1688], ["/outils", 1600], ["/finances", 1850], ["/qui-decide", 1900 /* 28/12/2026 (porteur) : + 62 px, la ligne « Tous les élus, Assemblée, Sénat » ; pire cas mesuré 1 881 px, voir qui-decide-court-web */], ["/procedure", 1100], ["/deliberations", 1000],
  ["/senateur?m=" + MAT.a, 2000], ["/annuaire-fiche", 1000], ["/elus", null],
  /* 27/12/2026 (porteur) : « réduire le scrolling au max pour toutes les taches ». */
  ["/presidentielle-2027", 1500], ["/presidentielles-passees", 1450], ["/vote", 1550], ["/sources", 1300], ["/confidentialite", 950], ["/incidents", 1700], ["/gouvernance", 1400], ["/repere-du-jour", 1900], ["/elections", 1920]];
const servis = fichiers();
const nav = await chromium.launch();
for (const [chemin, plafond] of PAGES) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/senat/**", r => { const c = r.request().url().split("/data/")[1].split("?")[0]; return servis[c] ? r.fulfill({ json: servis[c] }) : r.fulfill({ status: 404, body: "" }); });
  await ctx.route("**/senateurs.json", r => r.fulfill({ json: LISTE }));
  const page = await ctx.newPage(); await page.goto(BASE + chemin, { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
  const m = await page.evaluate(() => { const h = Math.max(...[...document.querySelectorAll('[role="main"]')].map(e => e.scrollHeight), 0), v = [...document.querySelectorAll('[data-testid="voir-aussi"]')].pop(); return { h, v: v ? Math.round(v.getBoundingClientRect().height) : 0 }; });
  if (plafond) ok(m.h > 300 && m.h <= plafond, `${chemin.split("?")[0]} : ${m.h} px, ${plafond} au plus`);
  else { const y = await page.getByText(/élus affichés/).first().evaluate(e => Math.round(e.getBoundingClientRect().bottom)); ok(y <= 1100, `${chemin} : « Vos élus » puis la liste, qui commence à ${y} px, 1 100 au plus`); }
  ok(m.v <= BLOC, `${chemin.split("?")[0]} : « Voir aussi » ${m.v ? `${m.v} px, ${BLOC} au plus` : "absent"}`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "hauteurs : zéro échec"); process.exit(echecs ? 1 : 0);
