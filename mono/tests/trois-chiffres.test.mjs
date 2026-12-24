/* « Ma commune » sur ordinateur : trois chiffres, une tendance (porteur, 24/12/2026). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { troisChiffres, tendanceDepenses } from "../packages/core/src/index.js";

const A = [["Recettes"], ["Dépenses"], ["Dette"], ["Investissement"], ["Personnel"], ["Impôts"]];
/* [population, recettes, /hab, dépenses, /hab, dette, /hab, investissement, /hab, personnel, /hab, impôts, /hab] */
const ex = ({ pop = 30000, dep = 2495, dette = 2336, inv = 777 } = {}) => [pop, 1e6, 2431, ...[dep, dette, inv].flatMap(h => (h === null ? [null, null] : [h * pop, h])), 1, 1, 1, 1];
const fiche = (a, b) => ({ comptes: { ...(a ? { 2024: a } : {}), 2025: b } });
const MOYENNE = { an: "2025", region: "Île-de-France", strates: { "20000-49999": { mediane: 1891, n: 131, total: 131 } } };
const lire = (b, { a = ex({ dep: 2372 }), nom = "Melun", moyenne = MOYENNE } = {}) => troisChiffres(fiche(a, b), { an: "2025", ex: b }, A, nom, { insee: "77288", moyenne });
const net = s => s.replace(/[\u202f\u00a0]/g, " ");

test("trois chiffres publiés : une phrase entière chacun, avec son année ; la médiane dit son périmètre, jamais « nationale »", () => {
  const r = lire(ex());
  assert.deepEqual(r.chiffres.map(c => net(c.phrase)), [
    "En 2025, Melun a dépensé 2 495 € par habitant, contre une médiane de 1 891 € en Île-de-France (communes de même taille).",
    "En 2025, Melun a investi 777 € par habitant, compris dans ses dépenses.",
    "Fin 2025, Melun devait encore 2 336 € par habitant."]);
  assert.equal(r.manque, null);
  assert.equal(net(lire(ex(), { moyenne: null }).chiffres[0].phrase), "En 2025, Melun a dépensé 2 495 € par habitant.");
  assert.equal(net(lire(ex(), { moyenne: { ...MOYENNE, an: "2024" } }).chiffres[0].phrase), "En 2025, Melun a dépensé 2 495 € par habitant.", "jamais la médiane d'une autre année");
  assert.match(lire(ex(), { nom: "Les Lilas" }).chiffres[0].phrase, /^En 2025, la commune des Lilas a dépensé/);
});

test("un chiffre non publié se dit et n'est jamais un zéro ; deux manquants : une seule phrase ; trois : rien", () => {
  for (const [trou, phrase, restent] of [[{ dette: null }, "Dette non publiée pour cette commune.", 2], [{ inv: null }, "Investissement non publié pour cette commune.", 2],
    [{ dep: null }, "Dépenses non publiées pour cette commune.", 2], [{ inv: null, dette: null }, "Investissement et dette non publiés pour cette commune.", 1]]) {
    const r = lire(ex(trou));
    assert.equal(r.chiffres.length, restent);
    assert.equal(r.manque, phrase);
    assert.ok(!r.chiffres.some(c => /^0/.test(c.valeur)));
  }
  assert.equal(lire(ex({ dep: null, inv: null, dette: null })), null);
});

test("un zéro publié est un fait ; un montant infime n'est pas un zéro", () => {
  const r = lire(ex({ dette: 0, inv: 0 }));
  assert.equal(r.manque, null);
  assert.deepEqual(r.chiffres.slice(1).map(c => c.phrase), ["En 2025, les comptes publiés ne portent aucun investissement.", "Fin 2025, les comptes publiés ne portent aucune dette."]);
  assert.deepEqual(r.chiffres.slice(1).map(c => c.valeur), ["Aucun", "Aucune"], "le zéro s'écrit en toutes lettres");
  const infime = ex({ dette: 0 }); infime[5] = 900;
  assert.match(lire(infime).chiffres[2].phrase, /devait encore moins d'un euro par habitant/);
});

test("la tendance porte ses deux années : hausse, baisse, stable, ou la raison de son absence", () => {
  const t = (a, b) => net(tendanceDepenses(fiche(a, b), A, "2025").texte);
  assert.equal(t(ex({ dep: 2372 }), ex()), "2024 → 2025 : +5,2 %");
  assert.equal(t(ex({ dep: 2600 }), ex()), "2024 → 2025 : −4 %");
  assert.equal(t(ex({ dep: 2490 }), ex()), "2024 → 2025 : stable");
  assert.equal(t(null, ex()), "2024 → 2025 : pas de comparaison, les dépenses 2024 ne sont pas publiées.");
  assert.equal(t(ex({ pop: 20000 }), ex()), "2024 → 2025 : pas de comparaison, la population publiée a trop changé.");
  assert.equal(tendanceDepenses(fiche(ex(), ex({ dep: null })), A, "2025"), null);
});
