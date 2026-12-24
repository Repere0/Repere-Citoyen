/* CORRECTIONS DU BENCH FICTIF (porteur, 08/12/2026) : ce que l'export web ne montre pas, gardé par lecture du code.
 * Usage : node --test apps/mobile/tests/bench-corrections.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const R = path.resolve(import.meta.dirname, "..");
const lire = f => fs.readFileSync(path.join(R, f), "utf8");

test("1. partage : le texte partagé passe par texteDePartage (phrase, producteur, date, lien)", () => {
  const s = lire("src/ui/reponse.tsx");
  assert.match(s, /texteDePartage\(/);
  assert.doesNotMatch(s, /`\$\{texte\}\\n\\nSource : \$\{sourceUrl\}`/, "l'ancien texte sans producteur ni date a disparu");
  const c = lire("src/app/(onglets)/chez-vous.tsx");
  /* 24/12/2026 (porteur) : le vote ne se partage plus ; reste le partage des comptes, avec sa source complète. */
  assert.equal((c.match(/partage=\{\{/g) || []).length, 1, "un seul partage dans Ma commune : les comptes");
  assert.equal((c.match(/source: srcComptesPublies\(/g) || []).length, 1, "il donne sa source complète");
});

test("2. clavier : l'apparition du clavier fait défiler l'étape 1 jusqu'à « Commencer »", () => {
  const s = lire("src/ui/bienvenue.tsx");
  assert.match(s, /Keyboard\.addListener\("keyboardDidShow"/);
  assert.match(s, /scrollToEnd\(/);
});

test("3. feuille de source : marge sous la barre d'état d'Android", () => {
  assert.match(lire("src/ui/source.tsx"), /paddingTop: \(Platform\.OS === "android" \? marges\.top : 0\)/);
});

test("6. tablette native de 1 024 dp et plus : la mise en page de l'ordinateur (même seuil lg)", () => {
  const s = lire("src/lib/bureau.ts");
  assert.match(s, /export const estBureau = \(largeur: number(, _os\?: string)?\) => largeur >= LG;/);
  assert.doesNotMatch(s, /os === "web" && largeur >= LG/);
});

test("4. recherche : l'aide ne s'affiche que sans saisie ; « Recherche… » pendant le chargement", () => {
  const s = lire("src/app/recherche.tsx");
  assert.match(s, /resultats === null && !filtre\.trim\(\) \?/);
  assert.match(s, />Recherche…<\/Text>/);
  assert.match(s, /maxWidth: 720, alignSelf: "center"/);
});

test("5. quiz : le score est à l'encre, jamais vert ou rouge ; le détail juste / fausse est écrit", () => {
  const s = lire("src/ui/quiz.tsx");
  assert.match(s, /testID="quiz-score"\s+style=\{\{[^}]*color: couleurs\.encre \}\}/);
  assert.doesNotMatch(s, /const teinte = justes/);
  assert.match(s, /testID="quiz-detail"/);
});

