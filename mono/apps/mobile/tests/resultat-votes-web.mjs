/* LE RÉSULTAT DES VOTES, ÉCRIT (porteur, V10, 15/12/2026). Écrit AVANT l'écran.
 * Mesuré en production le 15/12/2026 : la fiche du scrutin n° 10424, motion de censure, affichait « 166 pour · 0 contre ·
 * 0 abstention » sans dire qu'elle n'était PAS adoptée ; la liste ne donnait jamais le résultat. Les deux scrutins servis
 * reprennent les champs réels de l'index publié (n° 10424 et n° 519, motion adoptée le 4 décembre 2024) et une loi.
 * Téléphone 390 × 844 et ordinateur 1440 × 900.
 * Usage : node apps/mobile/tests/resultat-votes-web.mjs http://localhost:8811 [captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3];
let echecs = 0;
const verifier = (ok, t) => { console.log((ok ? "ok    " : "ECHEC ") + t); if (!ok) echecs++; };

const SOURCE = { producteur_affiche: "Assemblée nationale", licence: "Licence Ouverte 2.0", url: "https://www.assemblee-nationale.fr", releve_le: "2026-12-15" };
const scrutins = [
  { n: "10424", d: "2026-12-14", ty: "motion de censure", s: "L'Assemblée nationale n'a pas adopté", nv: "166",
    t: "la motion de censure déposée en application de l'article 49, alinéa 3, de la Constitution par M. Boris Vallaud et 60 députés.",
    dec: { pour: "166", contre: "0", abstentions: "0" }, url: "https://www.assemblee-nationale.fr/dyn/17/scrutins/10424", lot: 0 },
  { n: "10417", d: "2026-12-10", ty: "scrutin public ordinaire", s: "l'Assemblée nationale a adopté", nv: "120",
    t: "l'ensemble de la proposition de loi visant à renforcer la protection et l'accompagnement des dirigeants d'entreprise confrontés à la maladie (première lecture).",
    dec: { pour: "110", contre: "4", abstentions: "6" }, url: "https://www.assemblee-nationale.fr/dyn/17/scrutins/10417", lot: 0 },
  { n: "519", d: "2024-12-04", ty: "motion de censure", s: "l'Assemblée nationale a adopté", nv: "331",
    t: "la motion de censure déposée en application de l'article 49, alinéa 3, de la Constitution par Mme Mathilde Panot et 181 membres de l'Assemblée.",
    dec: { pour: "331", contre: "0", abstentions: "0" }, url: "https://www.assemblee-nationale.fr/dyn/17/scrutins/519", lot: 0 },
];
const index = { v: 2, source: SOURCE, total_source: 3, total_publics: 3, taille_lot: 64, scrutins };
const paquet = { v: 2, source: SOURCE, lot: 0, scrutins: scrutins.map(x => ({ ...x, u: "VTS" + x.n, groupes: [] })) };

const nav = await chromium.launch();
for (const [vue, taille] of [["mobile", { width: 390, height: 844 }], ["ordinateur", { width: 1440, height: 900 }]]) {
  const ctx = await nav.newContext({ viewport: taille, serviceWorkers: "block" });
  await ctx.addInitScript(() => { localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Test", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); });
  await ctx.route(/\/data\/empreintes\.json/, r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/scrutins-index.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(index) }));
  await ctx.route("**/scrutins-details/0000.json", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(paquet) }));
  const page = await ctx.newPage();
  const erreurs = []; page.on("pageerror", e => erreurs.push(e.message));
  await page.goto(BASE + "/scrutins", { waitUntil: "networkidle" });
  const cartes = page.locator('[aria-label^="Scrutin n°"]');
  await cartes.first().waitFor({ timeout: 20000 }).catch(() => {});
  const liste = await page.locator("body").innerText();
  verifier(/n° 10424 · Non adopté/.test(liste) && /n° 10417 · Adopté/.test(liste) && /n° 519 · Adopté/.test(liste), `${vue} : la liste écrit le résultat de chaque scrutin`);

  await cartes.filter({ hasText: "10424" }).first().click(); await page.waitForTimeout(1200);
  const fiche = page.getByTestId("fiche-scrutin");
  verifier(await page.getByTestId("issue-scrutin").first().innerText().catch(() => "") === "Non adopté", `${vue} : motion n° 10424, « Non adopté » est écrit en tête`);
  const t = await fiche.innerText().catch(() => "");
  verifier(!/0 contre|0 abstention/.test(t) && /166 votes pour/.test(t), `${vue} : motion de censure, jamais « 0 contre » ni « 0 abstention » (${t.slice(0, 160).replace(/\n/g, " | ")})`);
  verifier(/seuls les votes « pour » sont comptés/.test(t), `${vue} : la note dit pourquoi seuls les « pour » sont comptés`);
  if (CAP) await page.screenshot({ path: `${CAP}/resultat-votes-${vue}.png` });
  await ctx.close();
  verifier(erreurs.length === 0, `${vue} : aucune erreur JavaScript ${erreurs[0] || ""}`);
}
await nav.close();
console.log(echecs ? `résultat des votes : ${echecs} échec(s)` : "résultat des votes : zéro échec");
process.exit(echecs ? 1 : 0);
