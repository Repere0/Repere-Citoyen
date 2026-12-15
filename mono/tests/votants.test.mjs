/* « X DÉPUTÉS ONT VOTÉ, SUR Y » (V10.1 P0-2, décision du porteur du 15/12/2026). Le champ publié `nv` est le nombre de
 * VOTANTS. On écrit ce nombre et l'effectif en exercice, chacun avec sa date ; on ne calcule pas d'absents
 * (invariant 8 ; l'ADR 0024, rédigée, n'est pas appliquée). Motion de censure : seuls les « pour » sont recensés, la
 * phrase ne s'écrit pas (le décompte « N votes pour » le dit déjà). */
import test from "node:test";
import assert from "node:assert/strict";
import { phraseVotants } from "../packages/core/src/index.js";

test("deux faits datés, aucun absent calculé", () => {
  const p = phraseVotants({ nv: "296", ty: "scrutin public solennel" }, { membres: 574, date: "2026-12-15" });
  assert.equal(p, "296 députés ont voté. L'Assemblée compte 574 députés en exercice au 15 décembre 2026.");
  assert.doesNotMatch(p, /278|absent|n'ont pas|non-votant/);
});
test("sans effectif publié : le nombre de votants seul", () => {
  assert.equal(phraseVotants({ nv: "296", ty: "scrutin public ordinaire" }, null), "296 députés ont voté.");
});
test("motion de censure, ou votants absents : rien", () => {
  assert.equal(phraseVotants({ nv: "166", ty: "motion de censure" }, { membres: 574, date: "2026-12-15" }), null);
  assert.equal(phraseVotants({ ty: "scrutin public ordinaire" }, { membres: 574, date: "2026-12-15" }), null);
});
test("un seul votant : singulier", () => {
  assert.equal(phraseVotants({ nv: "1", ty: "scrutin public ordinaire" }, null), "1 député a voté.");
});
