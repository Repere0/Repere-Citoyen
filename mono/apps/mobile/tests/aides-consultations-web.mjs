/* AIDES ET CONSULTATIONS À L'ÉCRAN (Bloc 4, 25/12/2026). Donnée servie par le test, jamais publiée.
 * Usage : node apps/mobile/tests/aides-consultations-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const source = { producteur: "ESSAI", licence: "Licence Ouverte 2.0", url: "https://exemple.gouv.fr/", maj: "2026-12-24", releve_le: "2026-12-25" };
const aide = (ref, fin) => ({ ref, nom: `ESSAI aide ${ref}`, pour: "Personnes d'essai", fin, url: "https://exemple.gouv.fr/" + ref });
const longue = "ESSAI Projet d'arrêté " + "relatif aux certificats d'économies d'énergie ".repeat(9).trim();
const plein = { v: 1, genere_le: "2026-12-25", aides: { source, liste: [aide("A", null), aide("B", "2027-02-22"), aide("C", "2026-12-24")] },
  consultations: { source, liste: [{ titre: "ESSAI close", organisme: "Ministère", fin: "2026-12-25", url: "https://exemple.gouv.fr/x" }, { titre: longue, organisme: "Ministère d'essai", fin: "2027-01-07", url: "https://exemple.gouv.fr/y" }] } };
const nav = await chromium.launch();
for (const [w, h] of [[360, 780], [1440, 900]]) for (const [cas, donnee] of [["complet", plein], ["une source en panne", { ...plein, consultations: null }], ["rien", null]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })));
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  let demandes = 0; await ctx.route("**/aides-consultations.json", r => { demandes++; return donnee ? r.fulfill({ json: donnee }) : r.fulfill({ status: 404, body: "" }); });
  const page = await ctx.newPage(), t = `${w} px, ${cas}`; await page.clock.setFixedTime(new Date("2026-12-26T10:00:00+01:00"));
  await page.goto(BASE + "/outils", { waitUntil: "networkidle" }); await page.waitForTimeout(700);
  ok(demandes === 0, `${t} : Outils ne télécharge rien`);
  await page.getByTestId("vers-aides").click(); await page.getByTestId("consultations").waitFor({ timeout: 15000 }); await page.waitForTimeout(500);
  const aides = await page.getByTestId("aide").allInnerTexts(), cons = await page.getByTestId("consultation").allInnerTexts(), tout = await page.getByTestId("aides-consultations").innerText();
  if (cas === "rien") ok(/aides de la Région sont momentanément indisponibles/.test(tout) && /consultations est momentanément indisponible/.test(tout) && !aides.length && !cons.length, `${t} : deux phrases vraies, aucune ligne vide`);
  else {
    ok(aides.length === 2 && /Date de fin non indiquée, à vérifier/.test(aides[0]) && /Fin : 22 février 2027/.test(aides[1]), `${t} : l'aide close depuis le relevé ne s'affiche plus, la fin est dite`);
    ok(!/€/.test(aides.join()) && /Source : ESSAI|ESSAI/.test(tout), `${t} : aucun montant, une source`);
  }
  if (cas === "complet") {
    ok(cons.length === 1 && cons[0].includes(longue) && /Jusqu'au 7 janvier 2027/.test(cons[0]) && /Repère ne recueille aucun avis/.test(tout), `${t} : le titre officiel entier, sa clôture, et la limite de la liste`);
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${t} : rien ne déborde`);
    if (CAP) await page.screenshot({ path: `${CAP}/aides-${w}.png` });
  }
  if (cas === "une source en panne") ok(/consultations est momentanément indisponible/.test(tout), `${t} : seule la partie manquante le dit`);
  ok(await page.getByRole("link", { name: /enquêtes publiques/i }).count() === 1, `${t} : un lien vers les enquêtes publiques`);
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "aides et consultations : zéro échec"); process.exit(echecs ? 1 : 0);
