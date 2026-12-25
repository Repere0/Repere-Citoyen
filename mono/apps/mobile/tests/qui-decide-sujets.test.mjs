/* « QUI S'OCCUPE DE… ? » (porteur, 25/12/2026) : une réponse sourcée par sujet, juste à Paris, dans la Métropole et ailleurs ; et l'absence locale en quatre temps. */
import test from "node:test";
import assert from "node:assert/strict";
import { deliberationsNonDisponibles, ETATS_COMMUNE, STATUTS_COUVERTURE } from "@repere/core";
const { SUJETS, trouverSujet } = await import("../src/lib/qui-decide-sujets.ts");
const { pagesPour } = await import("../src/lib/pages.ts");
const CAS = [[false, "77"], [true, "94"], [true, "93"], [true, "75"]];

test("chaque sujet répond en trois phrases au plus, avec une source https, partout en Île-de-France", () => {
  assert.equal(new Set(SUJETS.map(s => s.cle)).size, SUJETS.length);
  for (const s of SUJETS) for (const [mgp, dep] of CAS) {
    const r = s.reponse(mgp, dep), src = s.source(mgp, dep);
    assert.ok(r.length > 20 && r.length < 260, `${s.cle} ${dep} : ${r.length}`);
    assert.match(src.url, /^https:\/\/www\.(collectivites-locales|legifrance)\.gouv\.fr|^https:\/\/www\.senat\.fr/, s.cle); assert.ok(src.producteur);
    assert.doesNotMatch(r, /mieux|pire|devrait|malheureusement/i);
  }
});
test("« qui décide pour mon collège ? » : le département ; à Paris, la Ville", () => {
  const c = trouverSujet("college");
  assert.equal(c.echelon, "dept"); assert.match(c.reponse(false, "77"), /^Le collège : le département/); assert.doesNotMatch(c.reponse(false, "77"), /Paris/); assert.match(c.reponse(true, "75"), /À Paris, la Ville/);
  assert.ok(pagesPour("collège").some(p => p.chemin === "/qui-decide"), "la recherche « collège » mène à Qui décide");
  assert.equal(trouverSujet("inventé"), null);
});
test("les exceptions vraies : déchets dans la Métropole, RSA en Seine-Saint-Denis, police à Paris", () => {
  assert.match(trouverSujet("dechets").reponse(true, "94"), /établissement public territorial/); assert.match(trouverSujet("dechets").reponse(true, "75"), /la Ville/);
  assert.match(trouverSujet("aides").reponse(true, "93"), /l'État finance le revenu de solidarité active/); assert.doesNotMatch(trouverSujet("aides").reponse(false, "77"), /État/);
  assert.match(trouverSujet("police").reponse(true, "75"), /préfet de police/);
});
test("des délibérations non disponibles : le fait, la raison, le démenti, la suite ; jamais « aucune délibération »", () => {
  for (const lu of [true, false]) {
    const v = Object.values(deliberationsNonDisponibles("Melun", lu)).join(" ");
    assert.match(v, /ne sont pas disponibles dans Repère/); assert.match(v, /Cela ne signifie pas/); assert.doesNotMatch(v, /aucune délibération|aucun document|pas d'activité|rien à signaler/i);
  }
  assert.match(deliberationsNonDisponibles("Melun", false).raison, /n'est pas arrivé/);
  assert.deepEqual(Object.keys(ETATS_COMMUNE), Object.keys(STATUTS_COUVERTURE)); assert.deepEqual([...new Set(Object.values(ETATS_COMMUNE))], ["Disponible", "Partiel", "Non disponible"]);
});
