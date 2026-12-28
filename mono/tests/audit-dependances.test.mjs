/* L'AUDIT DES DÉPENDANCES (28/12/2026) : rouge pour une faille critique, signalé sinon, « non vérifié » quand le registre se tait. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { bilan, lire } from "../../outils/audit_dependances.mjs";

const compte = p => ({ metadata: { vulnerabilities: { critical: 0, high: 0, moderate: 0, low: 0, ...p } } });
const npm = (n, s) => JSON.stringify({ ...compte({ [s]: 1 }), vulnerabilities: { [n]: { name: n, severity: s } } });

test("critique : erreur ; élevée : avertissement ; rien : silence", () => {
  const c = bilan([{ nom: "app", texte: npm("ws", "critical") }]); assert.equal(c.critique, true); assert.match(c.alertes[0], /^::error.*ws \(critique\)/);
  const h = bilan([{ nom: "app", texte: npm("ws", "high") }]); assert.equal(h.critique, false); assert.match(h.alertes[0], /^::warning.*ws \(élevée\)/);
  assert.deepEqual(bilan([{ nom: "app", texte: JSON.stringify(compte()) }]).alertes, []);
});
test("le format de pnpm est lu", () => assert.deepEqual(lire(JSON.stringify({ ...compte({ high: 1 }), advisories: { 1: { module_name: "x", severity: "high" } } })).graves, ["x (élevée)"]));
test("un rapport vide, illisible ou en erreur n'est jamais « aucune faille »", () => {
  for (const t of ["", "<html>", '{"error":{"code":"ENOTFOUND"}}']) { const b = bilan([{ nom: "app", texte: t }]); assert.match(b.texte, /non vérifié/); assert.match(b.alertes[0], /^::warning.*non vérifié/); }
});
test("le workflow tourne sur les PR et à chaque arrivée sur main, en lecture seule", () => {
  const w = fs.readFileSync("../.github/workflows/security-audit.yml", "utf8");
  assert.match(w, /pull_request:\n {4}branches: \[main\]/); assert.match(w, /push:\n {4}branches: \[main\]/);
  assert.match(w, /permissions:\n {2}contents: read\n\njobs/); assert.doesNotMatch(w, /secrets\.|write/);
});
