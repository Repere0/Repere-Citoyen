/* L'ACCUEIL DE L'ORDINATEUR TIENT À 1 440 x 900 AVEC UNE SEMAINE PARLEMENTAIRE CHARGÉE (15/12/2026).
 * Mesuré : bureau-web.mjs tombe dans la CI sur « 1440 x 900, / : la page ne défile pas (dépasse de 20 px) », sur
 * toutes les PR, y compris celle qui ne change qu'une ligne d'un test : c'est la donnée du jour. En production
 * (Meaux, sombre, bandeau de démonstration), l'accueil dépassait de 179 px ; le bloc qui pousse est « Cette semaine
 * au Parlement » (de 780 à 1 071 px). Dans le conteneur, l'agenda est absent : le bloc se réduit à une phrase, et le
 * défaut ne se voit pas. Ici, l'agenda est servi par le test : une séance ou plus CHAQUE jour de la semaine, comme le
 * 15/12 (27 séances). Les dates sont calculées depuis l'horloge, à l'heure de Paris (aucune date en dur).
 * Propriété gardée : à 1 440 x 900, l'accueil ne défile pas en semaine normale, et de 200 px au plus en semaine chargée.
 * Usage : node apps/mobile/tests/bureau-accueil-agenda-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3];
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };
const jourParis = d => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const J = k => jourParis(new Date(Date.now() + k * 864e5));
/* Deux semaines servies par le test (porteur, 15/12/2026) :
 *   - NORMALE : deux séances par jour ouvré, aucune le week-end, aucun vote solennel -> zéro défilement ;
 *   - CHARGÉE : quatre séances chaque jour et trois votes solennels annoncés -> 200 px au plus. Au-delà, la garde
 *     bloque : la cause est à chercher (docs/PRINCIPES-ISOLATION.md). */
const TOLERANCE_CHARGEE = 200;
const semaine = chargee => {
  const evenements = [];
  for (let k = -7; k <= 7; k++) {
    const jour = new Date(J(k) + "T12:00:00Z").getUTCDay();
    const heures = chargee ? ["09:30", "15:00", "21:30", "10:00"] : jour === 0 || jour === 6 ? [] : ["15:00", "21:30"];
    for (const h of heures) evenements.push({ debut: `${J(k)}T${h}`, titre: `ESSAI Séance du ${J(k)} à ${h} : examen d'un projet de loi relatif à l'essai`, categorie: "Séance publique" });
  }
  if (chargee) for (const k of [1, 2, 3]) evenements.push({ debut: `${J(k)}T16:30`, titre: `Vote solennel sur l'ensemble du projet de loi relatif à l'essai numéro ${k}, adopté par le Sénat après engagement de la procédure accélérée`, categorie: "Séance publique" });
  return { source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: J(0) }, evenements };
};
const MARGE_MIN = 30;
const depassement = page => page.evaluate(() => { let pire = 0; for (const e of document.querySelectorAll("*")) { const r = e.getBoundingClientRect(); if (r.width > window.innerWidth * 0.6 && e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)) pire = Math.max(pire, e.scrollHeight - e.clientHeight); } return pire; });
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [mode, chargee] of [["sombre", false], ["clair", false], ["sombre", true]]) {
  const AGENDA = semaine(chargee);
  const nomSemaine = chargee ? "semaine chargée" : "semaine normale";
  const plafond = chargee ? TOLERANCE_CHARGEE : 0;
  /* Fuseau FIXÉ hors de Paris (15/12/2026) : la CI tourne en UTC, ce qui ajoute la note « heures de Paris » ; un lecteur
     des Antilles la voit aussi. Le local mesurait 37 px libres en heure de Paris, la CI 17 : le pire cas est essayé partout. */
  const ctx = await nav.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block", timezoneId: "America/Guadeloupe" });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/agenda-an.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(AGENDA) }));
  await ctx.addInitScript(m => {
    localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, animationsReduites: true, mode: m, alertes: [] }));
    localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77284" }));
  }, mode);
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  const semaineVue = await page.getByTestId("semaine-parlement").isVisible().catch(() => false);
  verifier(semaineVue, `${mode}, ${nomSemaine} : la semaine au Parlement est affichée (l'essai porte sur elle)`);
  const dep = await depassement(page);
  /* 15/12/2026 (porteur) : 0 px de dépassement ne suffit pas. En local il restait 1 px de marge ; sur la CI (autre
     version de Chromium), une ligne se repliait de plus et l'accueil débordait de 27 px. En semaine normale, on exige
     donc une MARGE d'au moins MARGE_MIN px sous la dernière rangée : une ligne repliée de plus doit encore tenir. */
  if (!chargee) {
    const marge = await page.evaluate(() => { const s = document.querySelector('[data-testid="semaine-parlement"]'); return s ? Math.round(innerHeight - s.parentElement.getBoundingClientRect().bottom) : -1; });
    /* Diagnostic (15/12/2026) : la CI mesure 20 px de moins qu'en local ; chaque bloc est journalisé pour comparer. */
    console.log("blocs : " + await page.evaluate(() => [...document.querySelectorAll("[data-testid]")].map(e => [e.getAttribute("data-testid"), e.getBoundingClientRect()])
      .filter(([, r]) => r.height > 0 && r.top < innerHeight).map(([t, r]) => `${t}@${Math.round(r.top)}+${Math.round(r.height)}`).join(" ")));
    verifier(marge >= MARGE_MIN, `${mode}, ${nomSemaine} : ${marge} px libres sous la dernière rangée (au moins ${MARGE_MIN})`);
  }
  verifier(dep <= plafond, `${mode}, ${nomSemaine}, 1440 x 900, / : dépasse de ${dep} px (plafond ${plafond})`);
  if (CAP) await page.screenshot({ path: `${CAP}/bureau-accueil-agenda-${mode}-${chargee ? "chargee" : "normale"}.png` });
  await ctx.close();
}
/* SANS COMMUNE (porteur, 26/12/2026) : l'agenda national s'affiche tout de suite, téléphone et ordinateur. */
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/data/agenda-an.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(semaine(true)) }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  const texte = await page.getByTestId("semaine-parlement").innerText({ timeout: 10000 }).catch(() => "");
  verifier(/3 votes solennels annoncés à l'Assemblée nationale cette semaine/.test(texte), `${w} px, sans commune : les votes solennels de la semaine sont annoncés (${texte.slice(0, 90).replace(/\n/g, " / ")})`);
  if (CAP) { await page.getByTestId("semaine-parlement").scrollIntoViewIfNeeded(); await page.screenshot({ path: `${CAP}/agenda-sans-commune-${w}.png` }); }
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("accueil de l'ordinateur avec une semaine chargée : zéro échec");
