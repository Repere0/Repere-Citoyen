/* LA COMPARAISON PAR STRATE (V10.1 P1-4, décision du porteur du 15/12/2026). La médiane brute d'Île-de-France compare
 * Melun à Paris et à des villages de 300 habitants. On compare à la médiane des communes d'Île-de-France de la MÊME
 * strate de population. Strates : celles de la DGCL pour les finances des communes (publications « Les finances des
 * communes », comptes de gestion) : coupure à 500, 2 000, 3 500, 5 000, 10 000, 20 000, 50 000, 100 000.
 * Population : celle que l'OFGL publie avec l'exercice (la même que le montant par habitant). Paris : à part. */
import test from "node:test";
import assert from "node:assert/strict";
import { strateDe, medianeParStrate } from "../packages/core/src/index.js";

test("les bornes des strates DGCL", () => {
  assert.equal(strateDe(499).cle, "0-499");
  assert.equal(strateDe(500).cle, "500-1999");
  assert.equal(strateDe(3499).cle, "2000-3499");
  assert.equal(strateDe(3500).cle, "3500-4999");
  assert.equal(strateDe(45995).cle, "20000-49999");
  assert.equal(strateDe(45995).libelle, "de 20 000 à 49 999 habitants");
  assert.equal(strateDe(120000).libelle, "de 100 000 habitants ou plus");
  assert.equal(strateDe(null), null);
  assert.equal(strateDe(0), null);
});

/* Paquets au format publié : comptes[an] = [population, montant0, parHab0, montant1, parHab1, ...] ; agrégat 1 = dépenses. */
const commune = (pop, hab) => ({ comptes: { "2025": [pop, 0, 0, hab === null ? null : pop * hab, hab] } });
const paquet = { communes: {
  "1": commune(30000, 2000), "2": commune(25000, 2200), "3": commune(40000, 2400), "4": commune(21000, 2600), "5": commune(49000, 2800),
  "6": commune(800, 900), "7": commune(1200, 1100),
  "75056": commune(2100000, 5000),
  "8": commune(30000, null),
} };

test("médiane de la strate : seules les communes de la même taille comptent", () => {
  const m = medianeParStrate([paquet], 1, "2025");
  assert.equal(m["20000-49999"].mediane, 2400);
  assert.equal(m["20000-49999"].n, 5);
  assert.equal(m["20000-49999"].total, 6);
});
test("moins de 5 communes dans la strate : pas de médiane", () => {
  const m = medianeParStrate([paquet], 1, "2025");
  assert.equal(m["500-1999"], undefined);
});
test("Paris n'entre dans aucune strate (commune et département, sans équivalent en Île-de-France)", () => {
  const m = medianeParStrate([paquet], 1, "2025");
  assert.equal(m["100000+"], undefined);
  assert.equal(strateDe(2100000, "75056"), null);
});

import { medianeDeStrate, phrasesStrate } from "../packages/core/src/index.js";

const exercice = { mediane: 1407, n: 1258, total: 1258, strates: { "20000-49999": { mediane: 1891, n: 131, total: 131 } } };

test("la médiane de SA strate, jamais la médiane brute de la région", () => {
  const m = medianeDeStrate(exercice, 43919, "77288");
  assert.equal(m.mediane, 1891);
  assert.equal(m.n, 131);
  assert.equal(m.strate.libelle, "de 20 000 à 49 999 habitants");
});
test("strate sans médiane, ou Paris : null, jamais un repli sur la médiane régionale", () => {
  assert.equal(medianeDeStrate(exercice, 120000, "92012"), null);
  assert.equal(medianeDeStrate(exercice, 2100000, "75056"), null);
  assert.equal(medianeDeStrate(null, 43919, "77288"), null);
});
test("les phrases : strate écrite, médiane, écart en %, calcul annoncé, aucun mot de rang", () => {
  const p = phrasesStrate("Melun", 2495, { mediane: 1891, n: 131, strate: { libelle: "de 20 000 à 49 999 habitants" }, an: "2025", region: "Île-de-France" });
  assert.equal(p.court, "Communes de 20 000 à 49 999 habitants d'Île-de-France : médiane 1 891 €");
  assert.equal(p.ecart, "+32 %");
  assert.match(p.rapport, /^1,3 fois la médiane des communes de sa taille$/);
  assert.match(p.note, /^Calcul Repère, comparaison factuelle, aucune commune n'est rangée : sur 131 communes d'Île-de-France de 20 000 à 49 999 habitants en 2025/);
  assert.match(p.note, /strates de population de la DGCL/i);
  const tout = Object.values(p).join(" ").toLowerCase();
  for (const mot of ["mieux", "pire", "top", "note", "score", "rang ", "meilleur"]) assert.ok(!tout.includes(mot) || mot === "note" && !/\bnote\b/.test(tout), `« ${mot} » dans ${tout}`);
});
test("au niveau de la médiane : « comme », écart 0 %", () => {
  const p = phrasesStrate("X", 1900, { mediane: 1891, n: 131, strate: { libelle: "de 20 000 à 49 999 habitants" }, an: "2025", region: "Île-de-France" });
  assert.equal(p.rapport, "Comme la médiane des communes de sa taille");
});
test("sans médiane de strate : une phrase vraie, pas de chiffre (doctrine du vide)", () => {
  assert.match(phrasesStrate("Paris", 5000, null, { insee: "75056", region: "Île-de-France" }).absente, /Paris est à la fois une commune et un département/);
  assert.match(phrasesStrate("Boulogne-Billancourt", 2000, null, { pop: 121000, insee: "92012", region: "Île-de-France" }).absente, /Moins de 5 communes d'Île-de-France de 100 000 habitants ou plus/);
});
