/* DEUX POPULATIONS SUR UN MÊME ÉCRAN (audit V4, R3, 15/12/2026).
 * Mesuré : la page Commune de Melun affichait « 45 995 hab. » (Insee, découpage Etalab) à côté de « 2 495 € par
 * habitant », que l'OFGL calcule avec SA population (43 919 pour 2025). Refaire la division avec le chiffre affiché
 * donnait 2 322 € : le lecteur ne pouvait pas retrouver le montant.
 * Propriété gardée : partout où Repère écrit le montant par habitant de l'OFGL, la phrase nomme la population qui a
 * servi au calcul, et cette population redonne bien le montant publié (contrôle indépendant : division brute). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mentionPopulationComptes, phraseDepensesParHabitant, ligneContexte } from "../packages/core/src/index.js";

const dep77 = JSON.parse(readFileSync(new URL("../data/departments/77.json", import.meta.url), "utf8"));
const melun2025 = dep77.communes["77288"].comptes["2025"];

test("la mention nomme la population de l'OFGL et son producteur", () => {
  const m = mentionPopulationComptes(melun2025);
  assert.ok(m, "Melun 2025 : aucune mention de population");
  assert.match(m, /OFGL/, `la mention ne nomme pas l'OFGL : ${m}`);
  const chiffre = Number(m.replace(/[\s  ]/g, "").match(/\d{4,}/)[0]);
  assert.equal(chiffre, melun2025[0], `Melun 2025 : la mention donne ${chiffre}, la population des comptes est ${melun2025[0]}`);
});

test("la population nommée redonne le montant par habitant publié (division brute, à 1 € près)", () => {
  const chiffre = Number(mentionPopulationComptes(melun2025).replace(/[\s  ]/g, "").match(/\d{4,}/)[0]);
  const [montant, parHab] = [melun2025[3], melun2025[4]];
  assert.ok(Math.abs(montant / chiffre - parHab) <= 1, `Melun 2025 : ${montant} / ${chiffre} = ${Math.round(montant / chiffre)}, publié ${parHab}`);
});

test("la phrase des dépenses par habitant porte la population du calcul", () => {
  const p = phraseDepensesParHabitant("Melun", "2025", 2495, melun2025);
  assert.match(p, /2\u00a0495 € par habitant/, "espace insécable : le nombre ne se coupe pas");
  assert.match(p.replace(/[  ]/g, " "), /43 919 habitants/, `la phrase ne dit pas la population du calcul : ${p}`);
});

test("sans population publiée, aucune mention n'est inventée", () => {
  assert.equal(mentionPopulationComptes([null, 1, 2]), null);
  assert.equal(mentionPopulationComptes(undefined), null);
  assert.doesNotMatch(phraseDepensesParHabitant("Melun", "2025", 2495, [null, 1, 2]), /habitants selon|OFGL/);
});

test("la ligne de contexte écrit les deux populations quand elles diffèrent, chacune avec son producteur", () => {
  const l = ligneContexte({ population: 45995, populationComptes: melun2025[0], code: "77288", court: true });
  assert.equal(l, "45 995 hab. (Insee) · 43 919 hab. pour les comptes (OFGL)");
  assert.equal(ligneContexte({ population: 45995, populationComptes: 45995, code: "77288", court: true }), "45 995 hab.", "égales : une seule");
  assert.equal(ligneContexte({ population: 45995, populationComptes: null, code: "77288", court: true }), "45 995 hab.", "absente : rien d'inventé");
});
