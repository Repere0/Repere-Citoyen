/* L'AGENDA DU SÉNAT RESTÉ AU DERNIER RELEVÉ REÇU (22/12/2026) : la carte de la semaine, la ligne et la fiche d'un
 * rendez-vous disent sa date ; l'Assemblée, à jour, n'en porte pas. Usage : node apps/mobile/tests/agenda-ancien-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const J = k => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() + k * 864e5));
const src = (p, k) => ({ producteur: p, licence: "non précisée", url: "https://www.senat.fr/", releve_le: J(k) });
const nav = await chromium.launch();
for (const w of [390, 1440]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  /* Horloge à 10 h : les rendez-vous d'essai sont à 23 h 50, et la CI de #238 est passée à 23 h 51 (23/12/2026). */
  await ctx.clock.setFixedTime(new Date(`${J(0)}T10:00:00+01:00`));
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/calendrier-senat.json", r => r.fulfill({ json: { source: src("Sénat (ESSAI)", -2), evenements: [{ debut: `${J(0)}T23:50`, titre: "ESSAI Séance du Sénat", categorie: "Séance publique" }] } }));
  await ctx.route("**/data/agenda-an.json", r => r.fulfill({ json: { source: src("Assemblée nationale (ESSAI)", 0), evenements: [{ debut: `${J(0)}T23:55`, titre: "ESSAI Séance de l'Assemblée", categorie: "Séance publique" }] } }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/a-venir", { waitUntil: "networkidle" }); await page.waitForTimeout(1000);
  const D = /Agenda du Sénat, dernière mise à jour\s*: .+ \(il y a 2 jours\)/;
  const semaine = await page.locator('[data-testid="semaine-parlement"]:visible').first().innerText();
  ok(D.test(semaine) && !/Agenda de l'Assemblée/.test(semaine), `${w} px : la carte de la semaine date l'agenda du Sénat, lui seul`);
  ok(/agenda du \d+/.test(await page.getByTestId("cal-prochain").innerText()), `${w} px : la carte « Aujourd'hui » porte la date de l'agenda`);
  await page.getByTestId("cal-prochain").getByRole("link").first().click(); await page.waitForTimeout(600);
  ok(D.test(await page.getByTestId("fiche-rdv").innerText()), `${w} px : la fiche du rendez-vous aussi`);
  await ctx.close();
}
await nav.close();
console.log(echecs ? `\n${echecs} ECHEC(S)` : "\nRESULTAT : un agenda ancien dit sa date partout où on le lit");
process.exit(echecs ? 1 : 0);
