/* L'écart à la médiane se lit (26/12/2026, vu en ligne : « +705 % » à Roissy-en-France) : à partir du double, un nombre de fois. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const s = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/lib/moyenne.ts"), "utf8");
const corps = /const rapport = depenses \/ mediane;\n\s*return ([\s\S]*?);\n\}/.exec(s)?.[1];
const fin = (ecart, depenses, mediane) => new Function("comparaison", "rapport", "fr1", `return ${corps}`)({ ecart }, depenses / mediane, x => x.toLocaleString("fr-FR"));
test("écart : un pourcentage sous le double, un nombre de fois au-delà", () => {
  assert.ok(corps, "finDePhrase introuvable");
  assert.match(fin("+32 %", 2495, 1891), /^, \+32\u00a0% par rapport à la médiane des communes de sa taille$/);
  assert.match(fin("+705 %", 10792, 1341), /^, soit 8\u00a0fois la médiane des communes de sa taille$/);
  assert.match(fin("−6 %", 2184, 2323), /^, −6\u00a0%/);
});
