// Décisions C4 à C10 du porteur (01/12/2026, méga-bench UX). Garde statique : lue dans le code, jamais recopiée d'un rendu.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ECHELONS } from "../../../packages/data-utils/src/invariants.js";

const ICI = path.dirname(fileURLToPath(import.meta.url));
const lire = f => fs.readFileSync(path.join(ICI, "../src", f), "utf8");

test("C4 : les étincelles des résumés de votes disent « IA, relue », jamais le calcul du budget", () => {
  const s = lire("ui/resume-clair.tsx");
  assert.match(s, /IA, relue/);
  assert.match(s, /icone: "calculator-outline"/);
});

test("C6 : plus d'option de contraste « Très élevé »", () => {
  const s = lire("app/confort-lecture.tsx");
  assert.doesNotMatch(s, /Très élevé/);
});

test("C7 : sans commune choisie, l'annuaire s'appelle « Trouver mes élus », pas « Mes élus »", () => {
  const s = lire("app/index.tsx");
  assert.doesNotMatch(s, /texte: "Mes élus"/);
  assert.match(s, /Trouver mes élus/);
});

test("C8 : la carte « Cette semaine au Parlement » vit dans l'onglet « Le calendrier »", () => {
  assert.match(lire("app/(onglets)/a-venir.tsx"), /<SemaineParlement\b/);
});

test("C9 : aucun bleu ni bleu-sarcelle parmi les couleurs d'échelon", () => {
  for (const [nom, hex] of Object.entries(ECHELONS)) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (d < 0.1) continue; /* un gris ou un noir */
    const teinte = (max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
    const h = (teinte + 360) % 360;
    /* Du sarcelle au bleu : de 170 à 250 degrés (le violet de la région, vers 263, n'en est pas). */
    assert.ok(!(h >= 170 && h <= 250), `${nom} ${hex} est un bleu (teinte ${Math.round(h)} degrés)`);
  }
});

test("C10 : « Calendrier » dans la barre d'onglets, « Le calendrier » en titre de l'écran", async () => {
  const s = lire("app/(onglets)/_layout.tsx");
  assert.match(s, /name="a-venir" options=\{\{ title: LIBELLES\.calendrier, tabBarLabel: etiquette\(LIBELLES\.calendrierOnglet\)/);
  assert.equal((await import("../../../packages/core/src/libelles.js")).LIBELLES.calendrierOnglet, "Calendrier");
});

test("C14 (seconde passe) : la commune est un gris neutre, distinct de toutes les couleurs de la jauge du budget", async () => {
  const { JAUGE_BUDGET_PAR_MODE } = await import("../src/lib/palette.ts");
  const hex = ECHELONS.ville.toLowerCase();
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  assert.ok(Math.max(r, g, b) - Math.min(r, g, b) <= 8, `la commune ${hex} n'est pas un gris`);
  const jauge = Object.values(JAUGE_BUDGET_PAR_MODE).flatMap(m => Object.values(m)).map(c => String(c).toLowerCase());
  assert.ok(!jauge.includes(hex), `la commune ${hex} reprend une couleur de la jauge (${jauge.join(", ")})`);
});
