/* COMPÉTENCES DES INTERCOMMUNALITÉS (26/12/2026) : le fichier versionné contre le découpage officiel, sans réseau. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lireInterco, nommerEpt } from "../src/lib/intercos-lecture.ts";
import { competencesIntercommunalite } from "../../../packages/core/src/visuels.js";
const D = JSON.parse(readFileSync(new URL("../../../scripts/decoupage-idf.json", import.meta.url), "utf8")).communes;

const R = JSON.parse(readFileSync(new URL("../src/lib/intercos-idf.json", import.meta.url), "utf8")), SOURCE_INTERCOS = R.source, intercoDe = c => lireInterco(R, c);

test("chaque commune d'Île-de-France trouve son intercommunalité, et son territoire dans la Métropole", () => {
  const codes = new Map(); for (const c of D) for (const e of [c.epci, c.ept]) if (e) codes.set(e.code, [...(codes.get(e.code) || []), c.codeInsee]);
  assert.equal(codes.size, 63);
  for (const [code, communes] of codes) {
    const i = intercoDe(code); assert.ok(i, code);
    assert.ok(i.communes >= communes.length, `${i.nom} : ${i.communes} communes, ${communes.length} en Île-de-France`);
    assert.ok(i.familles.length && i.familles.every(f => f.titre && f.noms.length), i.nom);
  }
  assert.equal(intercoDe("000000000"), null); assert.equal(intercoDe(null), null);
});
test("source, licence et date ; libellés lisibles, sans renvoi d'article ni nom d'élu", () => {
  assert.ok(SOURCE_INTERCOS.producteur && SOURCE_INTERCOS.licence && /^https:/.test(SOURCE_INTERCOS.url) && /^\d{4}-\d{2}-\d{2}$/.test(SOURCE_INTERCOS.releve_le));
  const t = readFileSync(new URL("../src/lib/intercos-idf.json", import.meta.url), "utf8"); assert.doesNotMatch(t, /président|téléphone|courriel|’/i);
  const g = intercoDe("200057974"); assert.equal(g.nature, "Établissement public territorial"); assert.equal(g.communes, 8);
  assert.ok(g.familles.flatMap(f => f.noms).some(n => /collecte des déchets/i.test(n)));
});
test("le territoire porte son nom là où l'écran disait ne pas l'avoir", () => {
  const p = competencesIntercommunalite({ agglo: { nom: "METROPOLE DU GRAND PARIS" }, regionCode: "11", dep: "92" }).precisions.map(x => nommerEpt(x, { nom: "Grand Paris Seine Ouest" }));
  assert.match(p.join(" "), /Il s'appelle Grand Paris Seine Ouest\./); assert.doesNotMatch(p.join(" "), /pas encore son nom/);
  assert.match(nommerEpt("x (Repère n'a pas encore son nom).", null), /pas encore/);
});
test("les sigles se disent en toutes lettres", () => {
  const noms = Object.keys(R.intercos).map(c => intercoDe(c).dite); assert.deepEqual(noms.filter(n => /\b(CA|CC|CU)\b|\([A-Z]+\)|ommunauté [Cc]ommunauté/.test(n)), []);
  assert.equal(intercoDe("200072130").dite, "la communauté d'agglomération du Pays de Meaux");
});
