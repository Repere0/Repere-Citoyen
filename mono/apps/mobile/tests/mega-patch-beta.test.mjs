/* MÉGA-PATCH BÊTA (porteur, 08/12/2026) : les correctifs NATIFS du bench fictif, que l'export web ne peut pas
 * reproduire (clavier Android, thème du système avant le premier profil, orientation tablette, barre de gestes dans
 * une modale, retour depuis Chrome). Gardés par lecture du code : ce n'est pas une mesure sur appareil.
 * Usage : node --test apps/mobile/tests/mega-patch-beta.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const R = path.resolve(import.meta.dirname, "..");
const lire = f => fs.readFileSync(path.join(R, f), "utf8");

test("thème (P1) : avant le premier profil, le téléphone suit le thème du système (plus de clair forcé)", () => {
  const s = lire("src/app/_layout.tsx");
  assert.match(s, /useState<ChoixTheme>\(Platform\.OS === "web" \? "sombre" : "systeme"\)/);
});

test("clavier (P1) : l'étape 1 évite le clavier sur Android aussi, et défile", () => {
  const s = lire("src/ui/bienvenue.tsx");
  /* Bench du 08/12/2026 (Léa, vrai Pixel 7) : le padding de KeyboardAvoidingView ne suffisait pas sur Android bord à
     bord. iOS le garde ; Android ajoute la hauteur réelle du clavier sous le contenu (tablette-p0.test.mjs). */
  assert.match(s, /<KeyboardAvoidingView behavior=\{Platform\.OS === "ios" \? "padding" : undefined\}/);
  assert.match(s, /paddingBottom: clavier/, "Android : la hauteur du clavier est compensée");
  assert.match(s, /<ScrollView[^>]*keyboardShouldPersistTaps="handled"/, "le contenu défile, et « Commencer » reste touchable clavier ouvert");
});

test("tablette (P1) : l'orientation n'est plus verrouillée en portrait (sinon Android met l'app en boîte aux lettres)", () => {
  const app = JSON.parse(lire("app.json")).expo;
  assert.equal(app.orientation, "default");
  assert.notEqual(app.web?.orientation, "portrait");
});

test("barre de gestes (P2) : la modale « Les rangs » prend ses propres marges de sécurité", () => {
  const s = lire("src/ui/quiz.tsx");
  assert.match(s, /<Modal[^>]*navigationBarTranslucent[^>]*>\s*<SafeAreaProvider>/);
});

test("navigation (P2) : une source s'ouvre dans un onglet intégré (Custom Tabs), le retour revient à la page", () => {
  const s = lire("src/lib/ouvrir-lien.ts");
  assert.match(s, /openBrowserAsync\(sur/);
  assert.match(JSON.parse(lire("package.json")).dependencies["expo-web-browser"] || "", /^~58\./);
});
