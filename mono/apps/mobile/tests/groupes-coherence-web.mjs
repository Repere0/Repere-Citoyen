/* UN GROUPE, UN SIGLE, UN EFFECTIF (V10.1 P0-1, 15/12/2026). Mesuré en production le 15/12 sur la page des votes :
 *   - l'hémicycle disait « DR », « EcoS », « Dem » (fichier des groupes de l'Assemblée) et la grille des positions
 *     « LR », « LÉ », « DEM » (table interne) : deux sigles pour un même groupe sur la même page ;
 *   - la légende comptait les sièges du plan (573, EPR 88) quand le fichier compte 574 députés (EPR 89) ;
 *   - une motion de censure montrait « 0 pour 0 contre 0 abst. » par groupe, alors que seuls les « pour » sont comptés.
 * Propriétés gardées, téléphone ET ordinateur. Données servies par le test (page.route).
 * Usage : node apps/mobile/tests/groupes-coherence-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811";
const CAP = process.argv[3];
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "ok    " : "ECHEC ") + texte); if (!ok) echecs++; };

/* 12 députés : EPR 3 (dont un sans siège sur le plan), DR 2, EcoS 2, Dem 2, LFI-NFP 2, NI 1. */
const membres = [["EPR", 3], ["DR", 2], ["EcoS", 2], ["Dem", 2], ["LFI-NFP", 2], ["NI", 1]];
const groupes = {}; let k = 0;
for (const [g, n] of membres) for (let i = 0; i < n; i++) groupes[`PA${++k}`] = { groupe: g, nom: `Député ${k}` };
const SOURCE = { producteur: "Assemblée nationale (essai)", producteur_affiche: "Assemblée nationale (essai)", licence: "Licence Ouverte 2.0", url: "https://exemple.invalid" };
const fichierGroupes = { v: 1, genere_le: "2026-12-15", source: SOURCE, groupes };
/* Le plan place 11 députés sur 12 : PA3 (EPR) n'y est pas encore. */
const ordreSalle = ["PA10", "PA11", "PA6", "PA7", "PA1", "PA2", "PA8", "PA9", "PA4", "PA5", "PA12"];
const plan = { source: SOURCE, genere_le: "2026-12-01",
  sieges: ordreSalle.map((a, i) => ({ n: i + 1, x: -0.95 + i * 0.19, y: 0.5, acteur: a })) };
const resume = { n: "10424", d: "2026-12-14", t: "La motion de censure déposée en application de l'article 49, alinéa 3, de la Constitution",
  ty: "motion de censure", s: "L'Assemblée nationale n'a pas adopté", dec: { pour: "4", contre: "0", abstentions: "0" }, nv: "4",
  url: "https://exemple.invalid/scrutin/10424", lot: 0 };
const nomsScrutin = [["PO1", "Ensemble pour la République", 0], ["PO2", "Droite Républicaine", 0], ["PO3", "Écologiste et Social", 2],
  ["PO4", "Les Démocrates", 0], ["PO5", "La France insoumise - Nouveau Front Populaire", 2], ["PO6", "Non inscrit", 0]];
const detail = { ...resume, u: resume.url, groupes: nomsScrutin.map(([ref, nom, pour]) => ({ ref, nom, couleur: "", pour, contre: 0, abstentions: 0,
  positions: Array.from({ length: pour }, (_, i) => ({ a: `${ref}-${i}`, n: `Député ${ref} ${i + 1}`, p: "p" })) })) };
const index = { v: 1, source: SOURCE, total_source: 1, total_publics: 1, taille_lot: 100, scrutins: [resume] };

const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
for (const [plateforme, W, H, mobile] of [["téléphone", 390, 844, true], ["ordinateur", 1440, 900, false]]) {
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: mobile, hasTouch: mobile, serviceWorkers: "block", timezoneId: "Europe/Paris" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenom: "Léa", prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })));
  await ctx.route("**/data/empreintes.json", r => r.fulfill({ status: 404, body: "" }));
  await ctx.route("**/deputes-groupes.json", r => r.fulfill({ json: fichierGroupes }));
  await ctx.route("**/hemicycle-plan.json", r => r.fulfill({ json: plan }));
  await ctx.route("**/scrutins-index.json", r => r.fulfill({ json: index }));
  await ctx.route("**/scrutins-details/0000.json", r => r.fulfill({ json: { v: 1, source: SOURCE, scrutins: [detail] } }));
  const page = await ctx.newPage();
  await page.goto(BASE + "/scrutins", { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  /* Sur ordinateur, la fiche s'ouvre quand on choisit le scrutin dans la liste. */
  if (!(await page.getByTestId("groupe-cellule").count())) await page.locator('[aria-label^="Scrutin n°"]').filter({ hasText: "10424" }).first().click().catch(() => {});
  await page.getByTestId("groupe-cellule").first().waitFor({ timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1000);
  const t = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  if (process.env.DEBUG) console.log(t.slice(0, 2000));

  /* L'effectif : celui du fichier, jamais celui du plan. */
  const ordre = (await page.getByTestId("hemicycle-ordre").innerText().catch(() => "")).replace(/\s+/g, " ");
  verifier(/^12 députés\./.test(ordre), `${plateforme} : l'hémicycle annonce 12 députés, l'effectif du fichier (« ${ordre} »)`);
  verifier(/11 sont dessinés à leur place réelle/.test(ordre) && /1 n'y figure pas encore/.test(ordre), `${plateforme} : l'écart entre le plan et le fichier est écrit`);
  /* 27/12/2026 : au téléphone, la légende se déplie. */ { const g = page.getByRole("button", { name: /^Les \d+ groupes\. Voir plus/ }); if (await g.count()) { await g.first().click(); await page.waitForTimeout(300); } }
  const legende = await page.locator('[aria-label*="députés. "]').evaluateAll(es => es.map(e => e.getAttribute("aria-label")));
  verifier(legende.some(l => /^EPR, 3 députés/.test(l)), `${plateforme} : la légende dit « EPR, 3 », l'effectif officiel (${legende.filter(l => /^EPR/.test(l)).join(" | ")})`);

  /* Les sigles : ceux de l'Assemblée, dans la grille comme dans l'hémicycle. */
  const cellules = (await page.getByTestId("groupe-cellule").allInnerTexts()).map(x => x.split("\n")[0].trim());
  verifier(["DR", "EcoS", "Dem", "NI"].every(x => cellules.includes(x)), `${plateforme} : la grille porte DR, EcoS, Dem, NI (${cellules.join(", ")})`);
  verifier(!cellules.some(x => ["LR", "LÉ", "DEM", "Non inscrit"].includes(x)), `${plateforme} : jamais LR, LÉ, DEM ni « Non inscrit » dans la grille`);

  /* Motion de censure : seuls les « pour » sont comptés, dans chaque groupe. */
  const textes = await page.getByTestId("groupe-cellule").allInnerTexts();
  verifier(textes.length > 0 && textes.every(x => !/contre|abst/.test(x)), `${plateforme} : aucune cellule de groupe n'écrit « contre » ni « abst. » pour une censure`);
  const etiquettes = await page.getByTestId("groupe-cellule").evaluateAll(es => es.map(e => e.getAttribute("aria-label")));
  verifier(etiquettes.every(e => !/contre|abstention/.test(e || "")), `${plateforme} : le lecteur d'écran n'entend pas non plus « 0 contre »`);
  if (CAP) await page.screenshot({ path: `${CAP}/groupes-coherence-${W}.png`, fullPage: true });
  await ctx.close();
}
await nav.close();
if (echecs) { console.log(`${echecs} échec(s)`); process.exit(1); }
console.log("cohérence des groupes : zéro échec");
