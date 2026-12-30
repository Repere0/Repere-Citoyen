/* ÉCRAN « SOURCES » : l'état de chaque famille de données (24/12/2026, P0). Le statut suit la date du jour de lecture. */
import { chromium } from "playwright";
const URL_ = process.argv[2] || "http://localhost:8811", captures = process.argv[3];
const f = (cle, nom, plus = {}) => ({ cle, nom, producteur: "Producteur ESSAI", licence: "Licence Ouverte 2.0", url: "https://www.data.gouv.fr/x", source: "2026-12-01", releve: "2026-12-24", delai: 7, delai_source: null, volume: { fichiers: 3, octets: 1234567 }, ...plus });
const etat = { v: 1, genere_le: "2026-12-24", familles: [f("a", "Votes ESSAI"), f("b", "Élus ESSAI", { bloquants: ["Essonne : version du 11 août 2026 gardée"] }), f("c", "Agenda ESSAI", { delai: 30 }), f("d", "Questions ESSAI", { delai: 30, anomalie: "volume en chute de 63 % sur 7 jours" })] };
const b = await chromium.launch(); let rouge = 0;
const dire = (ok, t) => { console.log(`${ok ? "ok" : "ECHEC"} ${t}`); if (!ok) rouge++; };
for (const [nom, jour, present, largeur] of [["le jour même", "2026-12-24", true, 360], ["dix jours après, hors ligne", "2027-01-03", true, 1280], ["tableau absent", "2026-12-24", false, 390]]) {
  const ctx = await b.newContext({ viewport: { width: largeur, height: 844 }, serviceWorkers: "block" });
  await ctx.clock.setFixedTime(new Date(`${jour}T10:00:00+01:00`));
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "T", prenomRepondu: true, alertes: [], animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/etat-donnees.json", r => (present ? r.fulfill({ json: etat }) : r.fulfill({ status: 404, body: "" })));
  const p = await ctx.newPage(); await p.goto(URL_ + "/sources");
  if (!present) { await p.getByTestId("etat-donnees-absent").waitFor({ timeout: 20000 }); dire(!(await p.getByTestId("etat-famille").count()), "tableau absent : une phrase, aucune forme vide"); await ctx.close(); continue; }
  { const v = p.getByRole("button", { name: /^L'état de chaque donnée\. \d+ familles? sur \d+/ }); await p.waitForTimeout(2500); if (await v.count()) await v.click(); }
  const resume = p.getByTestId("etat-donnees-resume"); await resume.waitFor({ timeout: 20000 });
  const attendu = jour === "2026-12-24" ? 3 : 2, lignes = p.getByTestId("etat-famille");
  dire(new RegExp(`^${attendu} familles de données sur 4`).test(await resume.innerText()), `${nom} : ${attendu} sur 4 à temps`);
  dire(await lignes.count() === 4 - attendu + 1 && /Essonne : version du/.test((await lignes.allInnerTexts()).join(" ")), `${nom} : les écarts se voient sans geste, avec la raison`);
  { const b = p.getByTestId("etat-anomalie"); dire(await b.count() === 1 && await b.innerText() === "Anomalie" && /Questions ESSAI[\s\S]*Relevée à temps\. Anomalie : volume en chute de 63 % sur 7 jours/.test((await lignes.allInnerTexts()).join("\n")), `${nom} : l'anomalie a son étiquette et sa raison`); }
  await p.getByTestId("etat-donnees-toutes").click();
  const t = (await lignes.allInnerTexts()).join("\n");
  dire(await lignes.count() === 4 && /Licence Ouverte 2\.0 · 3 fichiers, 1,2 Mo/.test(t) && /Relevée le 24 décembre 2026, délai de 30 jours/.test(t), `${nom} : toutes les familles, avec relevé, délai, licence et volume`);
  dire(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${largeur} px : aucun débordement`);
  if (captures) await p.getByTestId("etat-famille").first().locator("xpath=..").screenshot({ path: `${captures}/etat-${largeur}.png` });
  await ctx.close();
}
/* 29/12/2026 (audit des pluriels) : une seule famille à temps s'écrit au singulier (« 1 famille … a été relevée »). */
{
  const seul = { v: 1, genere_le: "2026-12-24", familles: [f("a", "Votes ESSAI"), f("b", "Élus ESSAI", { releve: "2026-11-01" }), f("c", "Agenda ESSAI", { releve: "2026-11-01" }), f("d", "Questions ESSAI", { releve: "2026-11-01" })] };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await ctx.clock.setFixedTime(new Date("2026-12-24T10:00:00+01:00"));
  await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "T", prenomRepondu: true, alertes: [], animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
  await ctx.route("**/data/etat-donnees.json", r => r.fulfill({ json: seul }));
  const p = await ctx.newPage(); await p.goto(URL_ + "/sources");
  { const v = p.getByRole("button", { name: /^L'état de chaque donnée\./ }); await p.waitForTimeout(2500); if (await v.count()) await v.click(); }
  const r = p.getByTestId("etat-donnees-resume"); await r.waitFor({ timeout: 20000 }).catch(() => {});
  const t = await r.innerText().catch(() => "");
  dire(/^1 famille de données sur 4 a été relevée à temps\./.test(t), `une seule famille à temps : singulier (« ${t.split(".")[0]} »)`);
  await ctx.close();
}
await b.close(); process.exit(rouge ? 1 : 0);
