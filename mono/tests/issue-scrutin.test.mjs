/* LE RÉSULTAT D'UN SCRUTIN, ÉCRIT (porteur, V10, 15/12/2026). Écrit AVANT le code.
 * Mesuré en production le 15/12/2026 : la fiche du scrutin n° 10424 (motion de censure) affichait « 166 pour · 0 contre ·
 * 0 abstention » sans dire que la motion n'était PAS adoptée. Le champ `s` publié porte le résultat : sur 10 427 scrutins,
 * deux valeurs seulement, « L'Assemblée nationale n'a pas adopté » (6 998) et « l'Assemblée nationale a adopté » (3 429).
 * Propriétés :
 *   1. le résultat est lu dans `s`, jamais déduit des nombres (une motion de censure à 166 pour n'est pas adoptée) ;
 *   2. une valeur inconnue ne devient jamais « adopté » ni « non adopté » : rien n'est écrit ;
 *   3. motion de censure : seuls les votes « pour » sont recensés (Constitution, art. 49). Le décompte ne dit JAMAIS
 *      « 0 contre » ni « 0 abstention » ; il dit pourquoi ils ne sont pas comptés. */
import test from "node:test";
import assert from "node:assert/strict";
import { issueDuScrutin, decompteLisible } from "../packages/core/src/index.js";

const motion = { ty: "motion de censure", s: "L'Assemblée nationale n'a pas adopté", dec: { pour: "166", contre: "0", abstentions: "0" } };
const loi = { ty: "scrutin public solennel", s: "l'Assemblée nationale a adopté", dec: { pour: "312", contre: "180", abstentions: "50" } };

test("issueDuScrutin : lu dans le champ publié, jamais dans les nombres", () => {
  assert.deepEqual(issueDuScrutin(motion), { adopte: false, libelle: "Non adopté" });
  assert.deepEqual(issueDuScrutin(loi), { adopte: true, libelle: "Adopté" });
  /* Les nombres seuls diraient « adopté » (166 pour, 0 contre) : ils ne sont pas lus. */
  assert.equal(issueDuScrutin({ ...motion, s: undefined }), null);
});

test("issueDuScrutin : une valeur inconnue n'est jamais devinée", () => {
  for (const s of ["", "en attente", "L'Assemblée nationale a pris acte", null])
    assert.equal(issueDuScrutin({ s }), null, String(s));
});

test("motion de censure : jamais « 0 contre » ; le décompte dit pourquoi seuls les « pour » sont comptés", () => {
  const d = decompteLisible(motion);
  assert.equal(d.phrase, "166 votes pour");
  assert.match(d.note, /seuls les votes « pour » sont comptés/);
  assert.match(d.note, /majorité absolue des membres/);
  assert.doesNotMatch(d.phrase + d.note, /0 contre|0 abstention/);
  assert.deepEqual(d.parts.map(p => p.cle), ["pour"]);
});

test("scrutin ordinaire : les trois parts, sans note", () => {
  const d = decompteLisible(loi);
  assert.equal(d.phrase, "312 pour · 180 contre · 50 abstentions");
  assert.equal(d.note, null);
  assert.deepEqual(d.parts.map(p => p.cle), ["pour", "contre", "abstentions"]);
});
