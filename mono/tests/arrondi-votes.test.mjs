/* L'ARRONDI DES POURCENTAGES DE VOTE (V10.1 P1-1, 15/12/2026). Mesuré (audit V10 § 4.3, scrutin 8434 local) : 420 pour,
 * 0 contre, 1 abstention s'affichaient « Pour 100 % » et « Abstention 0 % ». Règle : une part non nulle ne s'écrit
 * jamais « 0 % » (« moins de 1 % ») ; une part n'est « 100 % » que si elle est seule (sinon « plus de 99 % »). Hors ces
 * deux cas, les entiers affichés font 100 (plus forts restes), pour que deux écrans ne disent pas deux chiffres. */
import test from "node:test";
import assert from "node:assert/strict";
import { pourcentagesVote } from "../packages/core/src/index.js";

test("420 pour, 0 contre, 1 abstention : ni « 100 % » ni « 0 % » pour l'abstention", () => {
  assert.deepEqual(pourcentagesVote([420, 0, 1]), ["plus de 99 %", "0 %", "moins de 1 %"]);
});
test("85 / 12 / 3 : trois entiers qui font 100", () => {
  assert.deepEqual(pourcentagesVote([85, 12, 3]), ["85 %", "12 %", "3 %"]);
});
test("plus forts restes : 1/3, 1/3, 1/3 font 34 + 33 + 33, jamais 99 ni 101", () => {
  const r = pourcentagesVote([1, 1, 1]).map(x => parseInt(x, 10));
  assert.equal(r.reduce((a, b) => a + b, 0), 100);
});
test("une seule position : 100 % est vrai", () => {
  assert.deepEqual(pourcentagesVote([312, 0, 0]), ["100 %", "0 %", "0 %"]);
});
test("aucun vote : aucun pourcentage inventé", () => {
  assert.deepEqual(pourcentagesVote([0, 0, 0]), [null, null, null]);
});

/* Les deux écrans qui écrivent des pourcentages de vote passent par cette règle, et par aucune autre. Avant : chacun
   avait son arrondi (le reste à l'abstention dans stitch.tsx, le dernier segment complété dans visuels.tsx). */
test("Repartition et VoteBarTricolor appellent pourcentagesVote, sans arrondi maison", async () => {
  const fs = await import("node:fs");
  const lire = f => fs.readFileSync(new URL(`../apps/mobile/src/ui/${f}`, import.meta.url), "utf8");
  const corps = (src, debut) => { const i = src.indexOf(debut); assert.ok(i > 0, debut + " introuvable"); return src.slice(i, src.indexOf("\n}\n", i)); };
  for (const [f, fn] of [["visuels.tsx", "export function Repartition("], ["stitch.tsx", "export function VoteBarTricolor("]]) {
    const c = corps(lire(f), fn);
    assert.match(c, /pourcentagesVote\(/, `${fn} (${f}) doit appeler pourcentagesVote`);
    assert.doesNotMatch(c, /Math\.round\([^)]*\*\s*100\)/, `${fn} (${f}) ne doit pas arrondir lui-même`);
  }
});
