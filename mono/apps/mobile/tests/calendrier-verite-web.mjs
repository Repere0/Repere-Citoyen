/* CALENDRIER : VÉRITÉ, PAS DE COMPTE À REBOURS, PLURIEL (porteur, captures du 29/12/2026 à 18 h 27). Mesuré sur main :
 *  - « Travaux des commissions semaine de contrôle » étiqueté « Sénat · Séance publique » (catégorie du flux du Sénat) ;
 *  - « Dans 7 jours · 14 h » en tête, « dans 103 jours » sous la prochaine élection : des comptes à rebours ;
 *  - « Voir les 1 jours suivants ».
 * Agenda d'ESSAI injecté (jamais une donnée réelle), horloge figée.
 * Usage : node apps/mobile/tests/calendrier-verite-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const jour = (base, k) => { const d = new Date(Date.UTC(+base.slice(0, 4), +base.slice(5, 7) - 1, +base.slice(8, 10) + k)); return d.toISOString().slice(0, 10); };
/* Un lundi : la semaine entière est devant nous. */
const J0 = "2027-01-04";
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
await ctx.clock.setFixedTime(new Date(`${J0}T08:00:00+01:00`));
await ctx.route("**/data/agenda-an.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
  source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: J0 },
  evenements: [{ debut: `${jour(J0, 7)}T15:00`, titre: "ESSAI Proposition de loi sur le logement", categorie: "Séance publique" }] }) }));
await ctx.route("**/data/calendrier-senat.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
  source: { producteur: "Sénat (ESSAI)", licence: "Licence ouverte", url: "https://www.senat.fr/agenda", releve_le: J0 },
  evenements: [{ debut: `${jour(J0, 7)}T14:00`, titre: "Travaux des commissions semaine de contrôle", categorie: "Séance publique" }] }) }));
await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
const page = await ctx.newPage();
await page.goto(BASE + "/a-venir", { waitUntil: "networkidle" }); await page.waitForTimeout(2000);
const t = await page.evaluate(() => document.body.innerText);
verifier(!/[Dd]ans \d+ jours?/.test(t), `aucun compte à rebours sur le calendrier (${(t.match(/[Dd]ans \d+ jours?/g) || []).join(", ") || "aucun"})`);
const tete = await page.getByTestId("cal-prochain").innerText().catch(() => "");
verifier(/Lundi 11 janvier/i.test(tete), `en tête, la date en lettres (« ${tete.split("\n")[0]} »)`);
verifier(!/Travaux des commissions[\s\S]{0,200}Séance publique|Séance publique[\s\S]{0,40}Travaux des commissions semaine/.test(t.replace(/Proposition de loi sur le logement[\s\S]*?(?=Travaux|$)/, "")), "« Travaux des commissions » n'est jamais étiqueté « Séance publique »");
verifier(/Sénat · Travaux des commissions/.test(t), "l'étiquette dit « Sénat · Travaux des commissions »");
const jalon = await page.getByTestId("jalon-election").innerText().catch(() => "");
verifier(!jalon || (/11 avril 2027/.test(jalon) && !/dans \d+/.test(jalon)), `prochaine élection : la date seule (« ${jalon.replace(/\n/g, " | ")} »)`);
verifier(!/Voir les 1 jours/.test(t), "jamais « Voir les 1 jours suivants »");
/* B4 et B5 (porteur, 29/12/2026) : une semaine sans séance n'affiche plus sept « – » ; l'explication est dans une bulle fermée. */
verifier(await page.locator('[data-testid="semaine-jour"]:visible').count() === 0, `semaine sans séance : la bande des sept jours est masquée (${await page.locator('[data-testid="semaine-jour"]:visible').count()})`);
verifier(await page.locator('[data-testid="pourquoi-sans-seance-bouton"]:visible').count() >= 1 && !/Sans séance publique, le travail continue/.test(t), "« Pourquoi aucune séance cette semaine ? » : une bulle fermée");
await page.locator('[data-testid="pourquoi-sans-seance-bouton"]:visible').first().click(); await page.waitForTimeout(150);
verifier(/le travail continue\s*:\s*en commission/.test(await page.locator('[data-testid="pourquoi-sans-seance-bulle"]:visible').first().innerText().catch(() => "")), "la bulle garde l'explication entière");
await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
verifier(!/[Dd]ans \d+ jours?/.test(await page.evaluate(() => document.body.innerText)), "accueil : aucun compte à rebours");
await ctx.close();
/* Le pluriel : un jour cette semaine, un jour la semaine suivante ; il reste UN jour à montrer. */
const ctx2 = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
await ctx2.clock.setFixedTime(new Date(`${J0}T08:00:00+01:00`));
await ctx2.route("**/data/agenda-an.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({
  source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: J0 },
  evenements: [{ debut: `${jour(J0, 1)}T15:00`, titre: "ESSAI Questions au Gouvernement", categorie: "Séance publique" }, { debut: `${jour(J0, 8)}T15:00`, titre: "ESSAI Proposition de loi", categorie: "Séance publique" }] }) }));
await ctx2.route("**/data/calendrier-senat.json", r => r.abort());
await ctx2.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
const page2 = await ctx2.newPage();
await page2.goto(BASE + "/a-venir", { waitUntil: "networkidle" }); await page2.waitForTimeout(2000);
const t2 = await page2.evaluate(() => document.body.innerText);
verifier(await page2.locator('[data-testid="semaine-jour"]:visible').count() === 7, "semaine avec une séance : la bande des sept jours reste");
verifier(/Voir le jour suivant/.test(t2) && !/Voir les 1 jours/.test(t2), `un seul jour restant : « Voir le jour suivant » (${(t2.match(/Voir (le jour suivant|les \d+ jours suivants)/) || ["rien"])[0]})`);
await ctx2.close(); await nav.close();
if (echecs) { console.error(`${echecs} échec(s)`); process.exit(1); }
console.log("calendrier : catégorie réelle, dates sans compte à rebours");
