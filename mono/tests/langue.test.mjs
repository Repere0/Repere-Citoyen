/* UNE SEULE VOIX (01/12/2026, patch UX P0 et langue ; méga-bench UX, UX-02, UX-06, UX-07, UX-17).
 * Les règles de langue vivent dans packages/core/src/langue.js : élision, casse des noms publiés en capitales,
 * nom lisible d'une intercommunalité, et la phrase EXACTE sur l'élection de ses membres. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { de, que, nomPropre, nomInterco, modeElectionInterco, SOURCE_FLECHAGE } from "../packages/core/src/index.js";

test("élision : « d'Amponville », « qu'Amponville », jamais devant une consonne ni un h", () => {
  assert.equal(de("Amponville"), "d'Amponville");
  assert.equal(de("Melun"), "de Melun");
  assert.equal(que("Amponville"), "qu'Amponville");
  assert.equal(que("Élancourt"), "qu'Élancourt");
  assert.equal(que("Melun"), "que Melun");
  assert.equal(que("Houilles"), "que Houilles");
});

test("nom propre : les capitales du Répertoire des élus deviennent la casse d'usage", () => {
  const cas = {
    "Kadir MEBAREK": "Kadir Mebarek",
    "Valérie PÉCRESSE": "Valérie Pécresse",
    "Adeline YON-BERTHELOT": "Adeline Yon-Berthelot",
    "Corentin LE FUR": "Corentin Le Fur",
    "Constance DE PÉLICHY": "Constance de Pélichy",
    "Jean-Luc D'ARCY": "Jean-Luc d'Arcy",
    "Denis JULLEMIER et Nathalie BEAULNES-SERENI": "Denis Jullemier et Nathalie Beaulnes-Sereni",
    "F.-X. DUPERAT": "F.-X. Duperat",
    "Arnaud Saint-Martin": "Arnaud Saint-Martin",
    "Agnès Firmin Le Bodo": "Agnès Firmin Le Bodo",
    "Christelle D'Intorni": "Christelle D'Intorni",
  };
  for (const [brut, attendu] of Object.entries(cas)) assert.equal(nomPropre(brut), attendu, brut);
  assert.equal(nomPropre(null), null);
  assert.equal(nomPropre(""), "");
});

test("nom d'intercommunalité : sigle développé, petits mots en minuscules, « Métropole » accentuée", () => {
  assert.equal(nomInterco("Ca Melun Val De Seine"), "Communauté d'agglomération Melun Val de Seine");
  assert.equal(nomInterco("CA Coeur d'Essonne Agglomération"), "Communauté d'agglomération Coeur d'Essonne Agglomération");
  assert.equal(nomInterco("Cc Plaines Et Monts De France"), "Communauté de communes Plaines et Monts de France");
  assert.equal(nomInterco("Cu Grand Paris Seine Et Oise"), "Communauté urbaine Grand Paris Seine et Oise");
  assert.equal(nomInterco("Metropole Du Grand Paris"), "Métropole du Grand Paris");
  assert.equal(nomInterco(null), null);
});

test("élection des membres de l'intercommunalité : exacte, ou rien (loi n° 2013-403)", () => {
  const f = modeElectionInterco({ interco: "Ca Melun Val De Seine", population: 43919 });
  assert.match(f, /suffrage universel direct/);
  assert.match(f, /fléch/);
  assert.match(f, /1 000 habitants et plus/);
  assert.doesNotMatch(f, /pas directement/);
  const t = modeElectionInterco({ interco: "Cc Gatinais Val De Loing", population: 360 });
  assert.match(t, /ordre du tableau/);
  assert.match(t, /moins de 1 000 habitants/);
  /* Près du seuil, la population publiée (OFGL) peut différer de la population légale : on dit les deux règles. */
  const pres = modeElectionInterco({ interco: "Cc X", population: 1040 });
  assert.match(pres, /1 000 habitants et plus/); assert.match(pres, /ordre du tableau/);
  /* Métropole, établissement territorial, intercommunalité inconnue ou population absente : aucune affirmation. */
  assert.equal(modeElectionInterco({ interco: "Metropole Du Grand Paris", population: 2100000 }), null);
  assert.equal(modeElectionInterco({ interco: "T7 Paris Terres D'Envol", population: 50000 }), null);
  assert.equal(modeElectionInterco({ interco: "Ca X", population: null }), null);
  assert.match(SOURCE_FLECHAGE.url, /^https:\/\/www\.collectivites-locales\.gouv\.fr\//);
});
