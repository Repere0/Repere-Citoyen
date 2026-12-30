/* LE CALENDRIER EN TROIS ZONES (porteur, 29/12/2026) :
 *  1. « À retenir maintenant » : la prochaine échéance de l'élection et la prochaine élection, la date seule, en tête ;
 *  2. « Ce qui vous concerne cette semaine » : les rendez-vous des 7 jours qui parlent des thèmes choisis, sinon une ligne vraie ;
 *  3. « Les rendez-vous » : la semaine au Parlement et la frise.
 * Agenda d'ESSAI, horloge figée au 4 janvier 2027. Usage : node apps/mobile/tests/calendrier-zones-web.mjs http://localhost:8811 */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
let echecs = 0;
const ok = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) echecs++; };
const nav = await chromium.launch();
const ouvrir = async (w, h, themes) => {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.clock.setFixedTime(new Date("2027-01-04T10:00:00+01:00"));
  await ctx.route("**/data/agenda-an.json", r => r.fulfill({ json: { source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: "2027-01-04" },
    evenements: [{ debut: "2027-01-05T15:00", titre: "ESSAI Séance publique", categorie: "Séance publique" }, { debut: "2027-01-06T09:30", titre: "ESSAI Commission des finances", categorie: "Réunion de commission" },
      { debut: "2027-01-20T09:30", titre: "ESSAI Projet de loi de finances rectificative", categorie: "Séance publique" }] } }));
  await ctx.route("**/data/calendrier-senat.json", r => r.abort());
  await ctx.addInitScript(t => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, themes: t })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); }, themes);
  const page = await ctx.newPage(); const erreurs = []; page.on("pageerror", e => erreurs.push(e.message));
  await page.goto(BASE + "/a-venir", { waitUntil: "networkidle" }); await page.waitForTimeout(1800);
  return { ctx, page, erreurs };
};
const haut = async (page, id) => { const l = page.locator(`[data-testid="${id}"]:visible`).first(); return (await l.count()) ? (await l.boundingBox())?.y ?? null : null; };
const texte = async (page, id) => (await page.locator(`[data-testid="${id}"]:visible`).first().innerText().catch(() => "")).replace(/\s+/g, " ").trim();

for (const [w, h] of [[390, 844], [1440, 900]]) {
  const t = `${w} px`;
  const { ctx, page, erreurs } = await ouvrir(w, h, ["Budget"]);
  const y = {}; for (const id of ["titre-a-retenir", "echeances-civiques", "titre-concerne", "titre-rendez-vous", "jour-frise"]) y[id] = await haut(page, id);
  ok(Object.values(y).every(v => v !== null), `${t} : tous les blocs sont là ${JSON.stringify(y)}`);
  ok(y["titre-concerne"] > y["titre-a-retenir"] && (w >= 1024 || y["titre-rendez-vous"] > y["titre-concerne"]), `${t} : les trois zones dans l'ordre${w >= 1024 ? " (zone 3 dans la colonne de droite)" : ""}`);
  if (w < 1024) ok(y["jour-frise"] > y["titre-rendez-vous"], `${t} : la frise est dans la zone 3`);
  { /* 30/12/2026 : sur ordinateur, le titre « Les rendez-vous » restait seul en bas de la colonne de gauche, son contenu à droite. */
    const gauche = async id => { const l = page.locator(`[data-testid="${id}"]:visible`).first(); return (await l.count()) ? (await l.boundingBox())?.x ?? null : null; };
    const xt = await gauche("titre-rendez-vous"), xf = await gauche("jour-frise");
    ok(xt !== null && xf !== null && Math.abs(xt - xf) < 120 && y["jour-frise"] > y["titre-rendez-vous"], `${t} : « Les rendez-vous » est dans la même colonne que les rendez-vous, juste au-dessus (x ${xt} / ${xf})`);
  }
  const note = await haut(page, "note-parlement");
  ok(note !== null && note > y["titre-rendez-vous"], `${t} : « concernent tout le pays » est sous « Les rendez-vous », pas au-dessus des élections`);
  ok(await page.getByTestId("phrase-calendrier").count() === 0, `${t} : plus de phrase des dates en tête (porteur, 23 h 27)`);
  ok(y["titre-a-retenir"] < h, `${t} : « À retenir maintenant » dans le premier écran (y = ${y["titre-a-retenir"]})`);
  const ech = await texte(page, "carte-echeance"), el = await texte(page, "jalon-election");
  ok(/5 mars 2027/.test(ech) && /inscrire/.test(ech), `${t} : carte de l'échéance (« ${ech} »)`);
  ok(/11 avril 2027/.test(el) && /présidentielle/i.test(el), `${t} : carte de la prochaine élection (« ${el} »)`);
  ok(![ech, el].some(x => /\bdans \d+|jours? restants?|J-\d/i.test(x)), `${t} : aucun compte à rebours dans la zone 1`);
  /* WCAG 2.5.3 : le nom suit l'ordre de ce qui se voit (étiquette, date, fait). */
  const noms = await page.locator('[data-testid="carte-echeance"]:visible, [data-testid="jalon-election"]:visible').evaluateAll(es => es.map(e => e.getAttribute("aria-label") || ""));
  ok(noms.length === 2 && /^Prochaine échéance : 5 mars 2027, Dernier jour/.test(noms[0]) && /^Prochaine élection : 11 avril 2027, Élection présidentielle/.test(noms[1]), `${t} : noms des cartes dans l'ordre visible (${noms.join(" | ").slice(0, 160)})`);
  ok(await page.locator('[data-testid="jalon-election"]').count() === 1, `${t} : le jalon n'apparaît qu'une fois (remonté, pas recopié)`);
  const items = await page.locator('[data-testid="concerne-item"]:visible').allInnerTexts();
  ok(items.length === 1 && /Commission des finances/.test(items[0]) && /Budget/.test(items[0]), `${t} : zone 2, le rendez-vous de la semaine sur le thème Budget (${JSON.stringify(items)})`);
  ok(!items.some(x => /rectificative/.test(x)), `${t} : zone 2, rien au-delà de 7 jours`);
  await page.locator('[data-testid="concerne-item"]:visible').first().click(); await page.waitForTimeout(600);
  ok(/Commission des finances/.test(await texte(page, "fiche-rdv-titre")), `${t} : un toucher ouvre la fiche du rendez-vous`);
  ok(erreurs.length === 0, `${t} : aucune erreur JavaScript ${erreurs[0] || ""}`);
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir(390, 844, []);
  ok(/aucun sujet/.test(await texte(page, "concerne-aucun-theme")) && /« Pour vous »/.test(await texte(page, "concerne-aucun-theme")), "sans sujet choisi : une ligne vraie, et le chemin vers « Pour vous », où se choisissent les sujets");
  await page.getByTestId("concerne-aucun-theme").click(); await page.waitForTimeout(800);
  ok(/pour-vous/.test(page.url()), "le lien ouvre « Pour vous »");
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir(390, 844, ["Santé"]);
  ok(/Aucun rendez-vous des 7 prochains jours ne parle de vos sujets \(Santé\)/.test(await texte(page, "concerne-rien")), "thème sans rendez-vous : une ligne vraie, jamais une forme vide");
  await ctx.close();
}
await nav.close(); console.log(echecs ? `${echecs} échec(s)` : "calendrier en trois zones : zéro échec"); process.exit(echecs ? 1 : 0);
