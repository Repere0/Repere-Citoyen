/* BENCH DU 08/12/2026, RUN 48109549368 (Claire, Pixel Tablet) : plantage à chaque lancement,
 * « IllegalArgumentException: Invalid accessibility role value: navigation ». Depuis #90, la tablette en paysage prend
 * la barre latérale de l'ordinateur, qui portait un rôle que seul le web connaît. Et (Léa, Pixel 7) : le clavier
 * cachait encore la moitié de « Commencer ».
 * Usage : node --test apps/mobile/tests/tablette-p0.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const R = path.resolve(import.meta.dirname, "..");
const lire = f => fs.readFileSync(path.join(R, f), "utf8");
const tous = d => fs.readdirSync(path.join(R, d), { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? tous(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []);

/* Les valeurs qu'accepte BaseViewManager.setAccessibilityRole (React Native, Android). Toute autre plante l'app. */
const ANDROID = new Set(["none", "button", "togglebutton", "link", "search", "image", "imagebutton", "keyboardkey",
  "text", "adjustable", "summary", "header", "alert", "checkbox", "combobox", "menu", "menubar", "menuitem",
  "progressbar", "radio", "radiogroup", "scrollbar", "spinbutton", "switch", "tab", "tablist", "timer", "list",
  "grid", "pager", "scrollview", "horizontalscrollview", "viewgroup", "webview", "drawerlayout", "slidingdrawer",
  "iconmenu", "toolbar"]);

test("aucun accessibilityRole littéral inconnu d'Android (sinon : plantage au rendu)", () => {
  const fautifs = [];
  for (const f of tous("src")) for (const m of lire(f).matchAll(/accessibilityRole=(?:"([a-z]+)"|\{"([a-z]+)"\})/g)) {
    const r = m[1] || m[2];
    if (!ANDROID.has(r)) fautifs.push(`${f} : ${r}`);
  }
  assert.deepEqual(fautifs, []);
});

test("la garde voit bien un rôle interdit (preuve qu'elle n'est pas aveugle)", () => {
  const t = '<View accessibilityRole="navigation" />';
  const r = [...t.matchAll(/accessibilityRole=(?:"([a-z]+)"|\{"([a-z]+)"\})/g)].map(m => m[1] || m[2]);
  assert.deepEqual(r.filter(x => !ANDROID.has(x)), ["navigation"]);
});

test("barre latérale : le rôle de navigation n'est posé que sur le web", () => {
  assert.match(lire("src/ui/bureau/barre-laterale.tsx"), /role=\{Platform\.OS === "web" \? "navigation" : undefined\}/);
});

test("clavier : la hauteur réelle du clavier pousse le contenu, puis l'étape défile après la mise en page", () => {
  const s = lire("src/ui/bienvenue.tsx");
  assert.match(s, /e\.endCoordinates\.height/);
  assert.match(s, /paddingBottom: clavier/);
  assert.match(s, /onContentSizeChange=/);
  assert.match(s, /behavior=\{Platform\.OS === "ios" \? "padding" : undefined\}/, "sur Android, pas de double compensation");
});

test("barre de vote : la barre et la légende partagent les mêmes pourcentages (somme 100, jamais 101)", () => {
  const s = lire("src/ui/visuels.tsx");
  assert.doesNotMatch(s, /dedans: `\$\{Math\.round\(x\.part \* 100\)\}/, "la barre n'arrondit plus seule");
  assert.match(s, /dedans: `\$\{pctDe\(x\.cle\)\}/);
});
