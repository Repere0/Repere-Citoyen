/* LES RANGS DES ÉLUS (30/12/2026) : « 9ème Vice-président » s'affiche « 9e vice-président ». Seul le rang change. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../src/lib/annuaire.ts", import.meta.url), "utf8");
const corps = /export const ordinal = ([\s\S]*?);\n/.exec(src)?.[1];
test("ordinaux — le rang à la française, la fonction intacte", () => {
  assert.ok(corps, "la fonction ordinal existe dans lib/annuaire.ts");
  const ordinal = eval(corps.replace(/: string \| undefined \| null|: string/g, ""));
  assert.equal(ordinal("9ème Vice-président du conseil départemental"), "9e vice-président du conseil départemental");
  assert.equal(ordinal("12ème Vice-présidente"), "12e vice-présidente");
  assert.equal(ordinal("1er Vice-président"), "1er vice-président");
  assert.equal(ordinal("Président du conseil régional"), "Président du conseil régional");
  assert.equal(ordinal("Maire"), "Maire");
  assert.equal(ordinal(undefined), "");
  assert.match(src, /fonction: ordinal\(e\.fonction\) \|\| "Conseil départemental"/);
});
