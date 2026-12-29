/* « RELEVÉ DU 29 DÉCEMBRE 2026 · AUJOURD'HUI » (porteur, 29/12/2026) : la date et « aujourd'hui » disaient deux fois la même
 * chose. Le jour même, la date seule ; dès le lendemain, l'âge revient (invariant 9 : une donnée ancienne ne passe pas pour
 * actuelle). Agenda d'ESSAI, horloge figée.
 * Usage : node apps/mobile/tests/date-du-jour-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const nav = await chromium.launch();
for (const [jour, attendu] of [["2027-01-04", /^Relevé de l'agenda du 4 janvier 2027(?![\s\S]*(aujourd|·))/], ["2027-01-05", /^Relevé de l'agenda du 4 janvier 2027\s·\s(il y a 1 jour|hier)/]]) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.clock.setFixedTime(new Date(`${jour}T10:00:00+01:00`));
  await ctx.route("**/data/agenda-an.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
    source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: "2027-01-04" },
    evenements: [{ debut: "2027-01-06T15:00", titre: "ESSAI Séance", categorie: "Séance publique" }] }) }));
  await ctx.route("**/data/calendrier-senat.json", r => r.abort());
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  const page = await ctx.newPage();
  await page.goto(BASE + "/a-venir", { waitUntil: "networkidle" }); await page.waitForTimeout(1800);
  const t = (await page.locator('[data-testid="maj-agenda"]:visible').first().innerText().catch(() => "")).replace(/\s+/g, " ").trim();
  verifier(attendu.test(t), `${jour} : « ${t} »`);
  await ctx.close();
}
await nav.close();
if (echecs) { console.error(`${echecs} échec(s)`); process.exit(1); }
console.log("date du jour : la date seule le jour même, l'âge dès le lendemain");
