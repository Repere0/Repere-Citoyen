/* « clean » n'est pas « prêt » (porteur, 23/12/2026) : vu sur #202 et #205, clean avec une épreuve en attente. */
import test from "node:test";
import assert from "node:assert/strict";
import { obstacles } from "../../outils/fusionner_pr.mjs";
const pr = { state: "open", mergeable_state: "clean", head: { sha: "a" } };
const r = (name, status, conclusion, run_number = 1, head_sha = "a") => ({ name, status, conclusion, run_number, head_sha });
const M = r("Mobile (application)", "completed", "success"), E = r("Épreuve (chaîne)", "completed", "success");
test("prête : tout est terminé et vert sur le commit de tête", () => assert.deepEqual(obstacles(pr, [M, E]), []));
test("clean mais pas prête : épreuve en attente, coupée, absente, ou verte sur un autre commit", () => {
  assert.match(obstacles(pr, [M, r("Épreuve (chaîne)", "pending", null)]).join(), /Épreuve.*pending/);
  assert.match(obstacles(pr, [M, r("Épreuve (chaîne)", "completed", "cancelled")]).join(), /cancelled/);
  assert.match(obstacles(pr, [M]).join(), /Épreuve : aucune exécution/);
  assert.match(obstacles(pr, [M, { ...E, head_sha: "b" }]).join(), /Épreuve : aucune exécution/);
});
test("relance : seule la dernière exécution compte, dans les deux sens", () => {
  assert.deepEqual(obstacles(pr, [M, r("Épreuve (chaîne)", "completed", "cancelled", 1), { ...E, run_number: 2 }]), []);
  assert.equal(obstacles(pr, [M, E, r("Épreuve (chaîne)", "in_progress", null, 2)]).length, 1);
});
test("conflit ou PR fermée : refus", () => { assert.equal(obstacles({ ...pr, mergeable_state: "dirty" }, [M, E]).length, 1); assert.equal(obstacles({ ...pr, state: "closed" }, [M, E]).length, 1); });
