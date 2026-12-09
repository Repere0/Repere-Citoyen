/* P0 DU 09/12/2026 : chaque écran s'abonne au thème, sinon la bascule clair / sombre ne le redessine pas (Parlement,
 * quiz, dictionnaire, élus restaient noirs sur PC). Usage : node --test apps/mobile/tests/theme-abonnement.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const R = path.resolve(import.meta.dirname, "..");
const ecrans = d => fs.readdirSync(path.join(R, d), { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? ecrans(path.join(d, e.name)) : e.name.endsWith(".tsx") && e.name !== "_layout.tsx" ? [path.join(d, e.name)] : []);
export function sansAbonnement(source) {
  const m = source.match(/export default function \w+\([^)]*\)[^{]*\{([\s\S]*?)\n  return\b/);
  return !m || !/\buseTheme\(\);/.test(m[1]);
}
test("chaque écran de app/ appelle useTheme() avant de rendre", () => {
  assert.deepEqual(ecrans("src/app").filter(f => sansAbonnement(fs.readFileSync(path.join(R, f), "utf8"))), []);
});
test("la garde voit un écran sans abonnement (preuve)", () => {
  assert.equal(sansAbonnement("export default function X() {\n  const a = 1;\n  return <View />;\n}"), true);
  assert.equal(sansAbonnement("export default function X() {\n  useTheme();\n  return <View />;\n}"), false);
});
test("le conteneur de l'ordinateur s'abonne aussi", () => {
  assert.match(fs.readFileSync(path.join(R, "src/ui/bureau/panneaux.tsx"), "utf8"), /export function EcranBureau\([^\n]*\) \{\n  useTheme\(\);/);
});
