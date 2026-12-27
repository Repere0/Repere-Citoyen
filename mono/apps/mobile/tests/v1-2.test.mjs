/* MÉGA-PATCH V1.2 (porteur, 08/12/2026, bench 48133321470) : ce que l'export web ne montre pas, gardé par lecture du
 * code. Écrit AVANT le code. Usage : node --test apps/mobile/tests/v1-2.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const R = path.resolve(import.meta.dirname, "..");
const lire = f => fs.readFileSync(path.join(R, f), "utf8");

/* ── Très grand texte (Martine, iPhone SE, taille d'accessibilité maximale ; ADR 0019) ── */
test("ADR 0019 : deux plafonds nommés, et seulement eux", () => {
  assert.match(lire("src/lib/theme.ts"), /export const PLAFOND_TEXTE = \{ grandTitre: 1\.5, actionCritique: 2 \} as const;/);
});
test("ADR 0019 : les grands titres de l'accueil sont plafonnés", () => {
  /* 26/12/2026 (ADR 0042) : la promesse est passée de la bienvenue à l'accueil, avec son plafond. */
  const i = lire("src/app/index.tsx");
  assert.match(i, /testID="promesse"[^>]*maxFontSizeMultiplier=\{PLAFOND_TEXTE\.grandTitre\}/);
  /* 24/12/2026 (accessibilité P0) : la marque n'est plus un titre, « Bonjour » est le seul titre principal ; son plafond reste. */
  assert.match(i, /style=\{s\.marque\} maxFontSizeMultiplier=\{PLAFOND_TEXTE\.grandTitre\}>Repère<\/Text>/);
});
test("ADR 0019 : « Commencer » est plafonné, centré, et le bouton grandit avec son texte", () => {
  const b = lire("src/ui/bienvenue.tsx");
  assert.match(b, /maxFontSizeMultiplier=\{PLAFOND_TEXTE\.actionCritique\}/);
  assert.match(b, /paddingVertical: PAS \* 3, paddingHorizontal: PAS \* 6/);
  assert.match(b, /textAlign: "center"[^}]*color: ACCENTS\.surAutorite/);
});
test("en-tête de l'accueil : en très grand texte, les outils passent sous la marque", () => {
  const i = lire("src/app/index.tsx");
  assert.match(i, /const grandTexte = fontScale >= 1\.6;/);
  assert.match(i, /s\.barreHaut, grandTexte && \{ flexDirection: "column", alignItems: "flex-start"/);
});

/* ── Accessibilité (Camille, VoiceOver) ── */
test("interrupteurs : le rôle switch et l'état checked restent (déjà là, gardés)", () => {
  const s = lire("src/ui/interrupteur.tsx");
  assert.match(s, /accessibilityRole="switch"/);
  assert.match(s, /accessibilityState=\{\{ checked: actif/);
  assert.doesNotMatch(lire("src/app/reglages.tsx"), /<Switch\b/, "les réglages n'emploient que l'Interrupteur");
});
test("onglets Assemblée / Sénat : rôle tab et état selected (déjà là, gardés)", () => {
  const s = lire("src/ui/stitch.tsx");
  assert.match(s, /accessibilityRole="tab" accessibilityState=\{\{ selected: on \}\}/);
});
test("icônes décoratives de l'accueil : cachées à VoiceOver avec leurs enfants", () => {
  const i = lire("src/app/index.tsx");
  assert.match(i, /testID="illustration-commune" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"/);
  assert.match(i, /name="search-outline" size=\{22\} color=\{D\.encre\} accessible=\{false\} importantForAccessibility="no"/);
});
test("libellé des animations : trois mots (porteur, 27/12/2026)", () => {
  assert.match(lire("src/app/reglages.tsx"), /texte="Moins d'animations"/);
});

/* 27/12/2026 (porteur, revue UX n° 5) : un seul dessin pour « ouvrir », le chevron bas. Tout élément qui se déplie est relu. */
test("aucun élément à déplier ne dessine « + » ni un chevron vers la droite", () => {
  const src = path.join(R, "src"), fautes = [];
  for (const f of fs.readdirSync(src, { recursive: true }).map(String).filter(n => n.endsWith(".tsx"))) {
    const s = fs.readFileSync(path.join(src, f), "utf8");
    if (/name=\{(ouvert|on|deplie) \? "(remove|add)"|name="add"|\{ouvert \? "−" : "\+"\}|rotate: ouvert \? "90deg"/.test(s)) fautes.push(f);
  }
  assert.deepEqual(fautes, []);
});
