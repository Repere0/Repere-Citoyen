/* CHAQUE DÉFINITION DU DICTIONNAIRE PORTE SA SOURCE (porteur, 27/12/2026, P0 vérité). « Intercommunalité » disait faux pendant des semaines, en texte libre. Un test ne juge pas si
 * une phrase est vraie ; il empêche qu'une définition entre sans page officielle, et il compte ce qui reste à faire. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { GLOSSAIRE, SIGLES_POLITIQUES, MOTS_SANS_SOURCE, REFERENCES_DICO, REFERENCES_MOTS, sourceDuMot } from "../packages/core/src/index.js";
const OFFICIELS = /^https:\/\/([a-z0-9-]+\.)*(gouv\.fr|vie-publique\.fr|assemblee-nationale\.fr|senat\.fr|conseil-constitutionnel\.fr|conseil-etat\.fr|insee\.fr|ccomptes\.fr|ofgl\.fr|ameli\.fr|caf\.fr|sante\.fr|hatvp\.fr|cnil\.fr|europa\.eu|oecd\.org|cnccfp\.fr)\//;

test("chaque mot a une source officielle, ou figure dans la liste de ce qui reste à sourcer", () => {
  const sans = Object.keys(GLOSSAIRE).filter(m => !sourceDuMot(m) && !MOTS_SANS_SOURCE.includes(m));
  assert.deepEqual(sans, [], "définition sans source : ajouter la page officielle dans references-mots.js, après l'avoir relue");
});
test("la liste à sourcer ne peut que raccourcir, et ne garde pas un mot déjà sourcé ou disparu", () => {
  assert.ok(MOTS_SANS_SOURCE.length <= 0, `${MOTS_SANS_SOURCE.length} mots sans source`);
  assert.deepEqual(MOTS_SANS_SOURCE.filter(m => sourceDuMot(m) || !GLOSSAIRE[m]), []);
});
test("les sources sont des sites officiels, et visent un mot du dictionnaire, une seule fois", () => {
  for (const [m, r] of [...Object.entries(REFERENCES_MOTS), ...Object.entries(REFERENCES_DICO)]) { assert.ok(GLOSSAIRE[m], `source sans mot : ${m}`); assert.match(r.url, OFFICIELS, m); assert.ok(r.texte.length > 5, m); }
  assert.deepEqual(Object.keys(REFERENCES_DICO).filter(m => Object.hasOwn(REFERENCES_MOTS, m)), []);
});
/* Les erreurs trouvées à la relecture du 27/12/2026 : elles ne reviennent pas. */
test("les définitions corrigées le 27/12/2026 ne reviennent pas à leur version fausse", () => {
  for (const [m, faux] of [["intercommunalité", /pas élus directement/], ["bp", /avant le début de l'exercice/], ["rsa", /versement relève des départements/], ["cpam", /assurance maladie des salariés/], ["csg", /proportionnel aux revenus/]]) assert.doesNotMatch(GLOSSAIRE[m].corps, faux, m);
  assert.match(GLOSSAIRE.ca.corps, /compte financier unique/);
});
/* Sigles politiques (porteur, 27/12/2026) : symétrie absolue. Une date ou un ancien nom chez un seul serait un traitement à part. */
const PARTIS = ["ps", "lr", "rn", "lfi", "eelv", "pcf", "modem", "udi"], GROUPES = ["epr", "hor", "dem", "gdr", "liot", "soc", "dr", "ecos", "udr", "groupe rn", "lfi-nfp"];
test("partis et groupes : même source, même phrase, aucune date de création", () => {
  for (const [liste, domaine] of [[PARTIS, /cnccfp\.fr/], [GROUPES, /assemblee-nationale\.fr/]]) {
    assert.equal(new Set(liste.map(m => sourceDuMot(m).url)).size, 1);
    for (const m of liste) { assert.match(sourceDuMot(m).url, domaine, m); assert.doesNotMatch(GLOSSAIRE[m].corps, /\b(19|20)\d\d\b|fondé|créé|renommé|s'appelait/, m); assert.match(GLOSSAIRE[m].corps, /deux choses différentes/, m); }
  }
  assert.equal(new Set(PARTIS.map(m => GLOSSAIRE[m].corps.split(". ")[0])).size, 1);
});
/* 28/12/2026 (porteur) : les onze groupes de l'Assemblée, pas cinq. Noms relus sur assemblee-nationale.fr ; un groupe n'est jamais décrit dans l'entrée d'un parti. */
test("les onze groupes de l'Assemblée sont tous définis, dans la même phrase", () => {
  for (const m of GROUPES) assert.match(GLOSSAIRE[m].corps, /^Sigle du groupe parlementaire « [^»]+ » à l'Assemblée nationale \(17e législature\)\. Un groupe et un parti sont deux choses différentes/, m);
  assert.deepEqual([...SIGLES_POLITIQUES].sort(), [...PARTIS, ...GROUPES].sort());
  assert.deepEqual(Object.keys(GLOSSAIRE).filter(m => /^(comptes|publication).*partis|groupes politiques$/i.test(sourceDuMot(m).texte)).sort(), [...PARTIS, ...GROUPES].sort());
  assert.equal(GROUPES.length, 11);
  for (const m of PARTIS) assert.doesNotMatch(GLOSSAIRE[m].corps, /à l'Assemblée nationale/, m);
  const tout = GROUPES.map(m => GLOSSAIRE[m].corps).join(" ").toLowerCase();
  for (const g of ["Rassemblement National", "Ensemble pour la République", "La France insoumise - Nouveau Front Populaire", "Socialistes et apparentés", "Droite Républicaine", "Écologiste et Social", "Les Démocrates", "Horizons & Indépendants", "Libertés, Indépendants, Outre-mer et Territoires", "Gauche Démocrate et Républicaine", "Union des droites pour la République"]) assert.ok(tout.includes(`« ${g} »`.toLowerCase()), g);
});
