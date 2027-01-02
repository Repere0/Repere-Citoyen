/* Profil de lecture et niveau de zoom (V26, ADR 0006) : la logique pure, sans stockage. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { valideProfil, visibleAuNiveau, PROFIL_DEFAUT, NIVEAUX_ZOOM, TAILLES_TEXTE, ESPACEMENTS, CONTRASTES } from "../packages/core/src/profil.js";

test("profil : un profil vide donne exactement les défauts", () => {
  assert.deepEqual(valideProfil(null), PROFIL_DEFAUT);
  assert.deepEqual(valideProfil({}), PROFIL_DEFAUT);
  assert.deepEqual(valideProfil("texte"), PROFIL_DEFAUT);
});

test("profil : une valeur hors liste revient au défaut de son seul champ", () => {
  const p = valideProfil({ tailleTexte: 999, niveauZoom: "rue", masquerImages: "oui", espacement: 1.8 });
  assert.equal(p.tailleTexte, PROFIL_DEFAUT.tailleTexte);
  assert.equal(p.masquerImages, PROFIL_DEFAUT.masquerImages);
  assert.equal(p.niveauZoom, "rue");
  assert.equal(p.espacement, 1.8);
});

test("profil : aucun champ inconnu n'est gardé", () => {
  const p = valideProfil({ commune: "77288", email: "x@y", tailleTexte: 22 });
  assert.deepEqual(Object.keys(p).sort(), Object.keys(PROFIL_DEFAUT).sort());
  assert.equal(p.tailleTexte, 22);
});

test("profil : toutes les valeurs listées sont acceptées", () => {
  for (const n of NIVEAUX_ZOOM) assert.equal(valideProfil({ niveauZoom: n }).niveauZoom, n);
  for (const t of TAILLES_TEXTE) assert.equal(valideProfil({ tailleTexte: t }).tailleTexte, t);
  for (const e of ESPACEMENTS) assert.equal(valideProfil({ espacement: e }).espacement, e);
  for (const c of CONTRASTES) assert.equal(valideProfil({ contraste: c }).contraste, c);
  /* 01/12/2026 (C6) : « Très élevé » retiré ; un profil gardé avec lui garde un contraste élevé. */
  assert.equal(valideProfil({ contraste: "tres-eleve" }).contraste, "eleve");
  assert.deepEqual(CONTRASTES, ["normal", "eleve"]);
});

test("zoom : « rue » ne garde que le local, « region » cache le national, « france » garde tout", () => {
  const echelons = ["ville", "agglo", "dept", "region", "france"];
  assert.deepEqual(echelons.filter(e => visibleAuNiveau("rue", e)), ["ville", "agglo", "dept"]);
  assert.deepEqual(echelons.filter(e => visibleAuNiveau("region", e)), ["ville", "agglo", "dept", "region"]);
  assert.deepEqual(echelons.filter(e => visibleAuNiveau("france", e)), echelons);
});

test("zoom : un échelon inconnu est caché en vue « rue » (jamais affiché par défaut)", () => {
  assert.equal(visibleAuNiveau("rue", "inconnu"), false);
});

test("D47 : « tout » n'existe plus ; un profil gardé avec « tout » devient « france »", () => {
  assert.equal(valideProfil({ niveauZoom: "tout" }).niveauZoom, "france");
  assert.deepEqual(NIVEAUX_ZOOM, ["rue", "region", "france"]);
  assert.equal(PROFIL_DEFAUT.niveauZoom, "france");
});

test("D45 : le profil par défaut est exactement celui du « Passer »", () => {
  assert.deepEqual(valideProfil({}), PROFIL_DEFAUT);
});

/* V35, bloc 1 (D67) : le mode d'affichage est gardé dans le même profil, sans nouvelle clé. */
import { MODES } from "../packages/core/src/profil.js";
test("D67 : le mode vaut auto, clair ou sombre ; une autre valeur revient au défaut, clair (Stitch, 09/11/2026)", () => {
  assert.deepEqual(MODES, ["auto", "clair", "sombre"]);
  for (const m of MODES) assert.equal(valideProfil({ mode: m }).mode, m);
  assert.equal(valideProfil({ mode: "noir" }).mode, "clair");
  assert.equal(valideProfil({}).mode, "clair");
  assert.equal(valideProfil({ mode: "sombre", tailleTexte: 22 }).tailleTexte, 22, "un champ voisin reste gardé");
});

/* V31, bloc 1 (D57) : thèmes d'intérêt. */
import { THEMES, themesDuTexte } from "../packages/core/src/themes.js";
test("thèmes : seules les valeurs de THEMES sont gardées, sans doublon", () => {
  assert.deepEqual(valideProfil({ themes: ["Santé", "inconnu", "Santé", "École"] }).themes, ["Santé", "École"]);
  assert.deepEqual(valideProfil({ themes: "Santé" }).themes, []);
  assert.deepEqual(valideProfil(null).themes, []);
  assert.equal(THEMES.length, 7);
});
test("thèmes : un titre se range par mots-clés, sans accents, en début de mot", () => {
  assert.deepEqual(themesDuTexte("Projet de loi sur les écoles et la santé"), ["Santé", "École"]);
  assert.deepEqual(themesDuTexte("Le budget de la commune"), ["Budget"]);
  assert.deepEqual(themesDuTexte("Une loi sans rapport"), []);
  assert.deepEqual(themesDuTexte("entraînement sportif"), [], "« train » ne doit pas être trouvé au milieu d'un mot");
});

/* 13/11/2026 (ADR 0009) : le prénom, facultatif, gardé dans repere.profil. La règle est pure : ce qui n'est pas un
   prénom (chiffres, balises, texte trop long) n'est jamais gardé, et rien n'est « réparé » en silence. */
test("prénom : gardé nettoyé (espaces, apostrophe typographique), 24 caractères au plus", async () => {
  const { nettoyerPrenom, PRENOM_MAX } = await import("../packages/core/src/profil.js");
  assert.equal(nettoyerPrenom("  Léa  "), "Léa");
  assert.equal(nettoyerPrenom("Jean   Pierre"), "Jean Pierre");
  assert.equal(nettoyerPrenom("Marie-Hélène"), "Marie-Hélène");
  assert.equal(nettoyerPrenom("N’Golo"), "N'Golo");
  assert.equal(nettoyerPrenom("A".repeat(PRENOM_MAX)), "A".repeat(PRENOM_MAX));
  assert.equal(nettoyerPrenom("A".repeat(PRENOM_MAX + 1)), "");
});
test("prénom : chiffres, signes, balises, vide ou autre chose qu'un texte ne sont pas gardés", async () => {
  const { nettoyerPrenom } = await import("../packages/core/src/profil.js");
  for (const v of ["", "   ", "R2D2", "<b>Léa</b>", "léa@exemple.fr", "-Léa", "Léa!", 12, null, undefined, { prenom: "Léa" }]) assert.equal(nettoyerPrenom(v), "", JSON.stringify(v));
});
test("prénom : valideProfil le garde, et un profil sans prénom vaut le défaut (vide)", () => {
  assert.equal(PROFIL_DEFAUT.prenom, "");
  assert.equal(valideProfil({ prenom: " Inès " }).prenom, "Inès");
  assert.equal(valideProfil({ prenom: "<script>" }).prenom, "");
  assert.equal(valideProfil({ tailleTexte: 18 }).prenom, "");
});

/* 26/12/2026 (porteur, ADR 0043) : le quiz n'a plus de points. Un total gardé avant n'est ni lu ni réécrit. */
test("quiz : un ancien total de points n'est plus gardé dans repere.profil", () => {
  assert.equal("points" in PROFIL_DEFAUT, false);
  assert.equal("points" in valideProfil({ points: 320, prenom: "Zoé" }), false);
});

/* 25/11/2026 (ADR 0013) : les alertes locales, dans repere.profil ; null = jamais demandé, [] = refusé. */
test("alertes : liste fixe, null gardé, nouveautés des 7 derniers jours seulement", async () => {
  const { nouveautes, ALERTES } = await import("../packages/core/src/alertes.js");
  assert.deepEqual(ALERTES, ["votes", "budgets", "elections", "actus"]);
  assert.equal(valideProfil({}).alertes, null, "jamais demandé : null");
  assert.deepEqual(valideProfil({ alertes: [] }).alertes, [], "refusé : [] gardé, on ne redemande pas");
  assert.deepEqual(valideProfil({ alertes: ["actus", "pirate", "votes", "votes"] }).alertes, ["votes", "actus"]);
  assert.equal(valideProfil({ alertes: "votes" }).alertes, null);
  const n = nouveautes({
    sujets: ["votes", "budgets", "actus", "elections"], aujourdhui: "2026-11-25",
    scrutins: [{ n: "1", d: "2026-11-24", t: "Loi A" }, { n: "4", d: "2026-11-23", t: "Projet de loi de finances pour 2027" }, { n: "2", d: "2026-11-18", t: "Loi trop ancienne" }, { n: "3", d: "2026-11-26", t: "Futur" }],
    actus: [{ titre: "Travaux rue X", date: "2026-11-22T10:00:00", lien: "https://x" }],
    election: { nom: "Municipales", jours: 12 },
  });
  assert.deepEqual(n.map(x => x.sujet + ":" + x.d), ["elections:2026-11-25", "votes:2026-11-24", "votes:2026-11-23", "actus:2026-11-22"]);
  /* 26/12/2026 : « Budgets » suit les scrutins au thème Budget, plus un fil choisi à la main ; jamais deux fois le même scrutin. */
  assert.deepEqual(nouveautes({ sujets: ["budgets"], aujourdhui: "2026-11-25", scrutins: [{ n: "1", d: "2026-11-24", t: "Loi A" }, { n: "4", d: "2026-11-23", t: "Projet de loi de finances pour 2027" }] }).map(x => x.sujet + ":" + x.d), ["budgets:2026-11-23"]);
  assert.deepEqual(nouveautes({ sujets: ["actus"], aujourdhui: "2026-11-25", scrutins: [{ n: "1", d: "2026-11-24", t: "Loi A" }] }), [], "un sujet non choisi ne remonte pas");
  assert.deepEqual(nouveautes({ sujets: null, aujourdhui: "2026-11-25", scrutins: [{ n: "1", d: "2026-11-24", t: "Loi A" }] }), []);
});

/* 02/12/2026 (porteur, ADR 0017) : « prenomRepondu » garde que la question du prénom a eu sa réponse (« Non merci » sur la
   carte, ou « Pas de prénom »). Un booléen, faux par défaut ; aucune autre valeur n'est gardée. */
test("profil : prenomRepondu est un booléen, faux par défaut (ADR 0017)", () => {
  assert.equal(PROFIL_DEFAUT.prenomRepondu, false);
  assert.equal(valideProfil({ prenomRepondu: true }).prenomRepondu, true);
  assert.equal(valideProfil({ prenomRepondu: "oui" }).prenomRepondu, false);
  assert.equal(valideProfil({ prenomRepondu: true, prenom: "" }).prenom, "");
});

/* 02/01/2027 (porteur, ADR 0050) : où le lecteur en est dans le parcours Présidentielle 2027. Un point d'entrée et des étapes vues, parmi deux listes
   fixes ; null tant qu'il n'a pas commencé. Ni date, ni réponse, ni résultat de quiz. */
test("progression2027 : null par défaut, deux listes fixes, rien d'autre (ADR 0050)", async () => {
  const { ENTREES_2027, ETAPES_2027 } = await import("../packages/core/src/profil.js");
  assert.equal(ETAPES_2027.length, 6);
  assert.equal(PROFIL_DEFAUT.progression2027, null);
  assert.equal(valideProfil({ tailleTexte: 18 }).progression2027, null, "jamais commencé : rien n'est gardé");
  const p = valideProfil({ progression2027: { entree: ENTREES_2027[1], vues: [ETAPES_2027[2], "pirate", ETAPES_2027[0], ETAPES_2027[0]], date: "2027-01-02", score: 3, reponses: [1] } }).progression2027;
  assert.deepEqual(p, { entree: ENTREES_2027[1], vues: [ETAPES_2027[0], ETAPES_2027[2]] }, "ordre du parcours, sans doublon ; date, score et réponses jetés");
  assert.deepEqual(valideProfil({ progression2027: p }).progression2027, p, "se relit à l'identique");
  for (const x of ["oui", [], 3, {}, { entree: "pirate", vues: [] }, { entree: "toString", vues: [ETAPES_2027[0]] }]) assert.equal(valideProfil({ progression2027: x }).progression2027, null, JSON.stringify(x));
  assert.deepEqual(valideProfil({ progression2027: { entree: ENTREES_2027[0], vues: "x" } }).progression2027, { entree: ENTREES_2027[0], vues: [] });
});

/* 02/01/2027 : docs/privacy-policy.md annonçait encore « les points du quiz » (retirés le 26/12/2026) et taisait la date de dernière visite. */
test("confidentialité : la page et docs/ disent mot pour mot ce que garde repere.profil", async () => {
  const { readFileSync } = await import("node:fs");
  const dit = f => (readFileSync(new URL(f, import.meta.url), "utf8").match(/vos réglages de lecture \(taille,[\s\S]*?ils ne quittent jamais votre appareil\./) || [])[0];
  const page = dit("../apps/mobile/src/app/confidentialite.tsx");
  assert.match(page, /les étapes vues/);
  assert.equal(dit("../../docs/privacy-policy.md"), page);
});
