/* UN SEUL EFFECTIF PAR GROUPE (V10.1 P0-1, 15/12/2026). Mesuré en production : la légende de l'hémicycle comptait
 * les sièges du PLAN de la salle (573, EPR 88) quand le fichier officiel des groupes (AMO) compte 574 députés, EPR 89 :
 * un député n'a pas encore de siège sur le plan publié. Le plan PLACE les points ; il ne compte pas les députés. */
import test from "node:test";
import assert from "node:assert/strict";
import { effectifsDansLaSalle } from "../packages/core/src/index.js";

const sieges = [
  { x: -0.9, y: 0.1, groupe: "LFI" }, { x: -0.8, y: 0.2, groupe: "LFI" },
  { x: 0.1, y: 0.5, groupe: "EPR" },
  { x: 0.9, y: 0.1, groupe: "RN" },
];
const officiel = [{ groupe: "EPR", sieges: 2 }, { groupe: "LFI", sieges: 2 }, { groupe: "NI", sieges: 1 }, { groupe: "RN", sieges: 1 }];

test("l'effectif vient du fichier officiel, l'ordre de la salle vient du plan", () => {
  const r = effectifsDansLaSalle(sieges, officiel);
  assert.deepEqual(r.parts, [{ groupe: "LFI", sieges: 2 }, { groupe: "EPR", sieges: 2 }, { groupe: "RN", sieges: 1 }, { groupe: "NI", sieges: 1 }]);
  assert.equal(r.total, 6);
  assert.equal(r.places, 4);
  assert.equal(r.horsPlan, 2);
});

test("un siège du plan dont le groupe n'est pas au fichier officiel ne crée pas d'effectif", () => {
  const r = effectifsDansLaSalle([...sieges, { x: 0, y: 0.9, groupe: "Inconnu" }], officiel);
  assert.equal(r.total, 6);
  assert.ok(!r.parts.some(p => p.groupe === "Inconnu"));
});

test("sans plan : l'effectif officiel, rien n'est placé", () => {
  const r = effectifsDansLaSalle([], officiel);
  assert.equal(r.total, 6); assert.equal(r.places, 0); assert.equal(r.horsPlan, 6);
});
