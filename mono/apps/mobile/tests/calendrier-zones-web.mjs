/* LE CALENDRIER EN TROIS ZONES (porteur, 29/12/2026) : les élections et dates civiques en tête, puis la semaine au Parlement, puis les
 * rendez-vous jour par jour. Agenda d'ESSAI, horloge figée. Usage : node apps/mobile/tests/calendrier-zones-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.clock.setFixedTime(new Date("2027-01-04T10:00:00+01:00"));
  await ctx.route("**/data/agenda-an.json", r => r.fulfill({ json: { source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: "2027-01-04" },
    evenements: [{ debut: "2027-01-05T15:00", titre: "ESSAI Séance publique", categorie: "Séance publique" }, { debut: "2027-01-06T09:30", titre: "ESSAI Commission des finances", categorie: "Réunion de commission" }] } }));
  await ctx.route("**/data/calendrier-senat.json", r => r.abort());
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const page = await ctx.newPage(), t = `${w} px`;
  await page.goto(BASE + "/a-venir", { waitUntil: "networkidle" }); await page.waitForTimeout(1800);
  const haut = async sel => { const l = page.locator(sel + ":visible").first(); return (await l.count()) ? (await l.boundingBox())?.y ?? null : null; };
  const [phrase, civ, jour] = [await haut('[data-testid="phrase-calendrier"]'), await haut('[data-testid="echeances-civiques"]'), await haut('[data-testid="jour-frise"]')];
  ok(phrase !== null && civ !== null && jour !== null, `${t} : les trois blocs sont là (${phrase}, ${civ}, ${jour})`);
  ok(civ !== null && phrase !== null && civ > phrase && (w >= 1024 || jour === null || civ < jour), `${t} : les dates civiques viennent juste après la phrase${w >= 1024 ? " (les rendez-vous sont dans la colonne de droite)" : ", avant les rendez-vous"}`);
  ok(civ !== null && civ < h, `${t} : les dates civiques sont dans le premier écran (y = ${civ})`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "calendrier en trois zones : zéro échec"); process.exit(echecs ? 1 : 0);
