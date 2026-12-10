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

/* C9 (01/12/2026, « aucun bleu ni bleu-sarcelle ») est remplacée par l'ADR 0020 (porteur, 09/12/2026, teintes bijou :
   l'interco devient pétrole). Ce qui reste : aucune teinte d'échelon ne reprend une couleur de vote. */
test("ADR 0020 (remplace C9) : aucune couleur d'échelon n'est une couleur de vote", async () => {
  const { COULEURS_VOTE, COULEURS_VOTE_DALTONIEN } = await import("../src/lib/palette.ts");
  const votes = [...Object.values(COULEURS_VOTE), ...Object.values(COULEURS_VOTE_DALTONIEN)].map(c => String(c).toLowerCase());
  for (const [nom, hex] of Object.entries(ECHELONS)) assert.ok(!votes.includes(hex.toLowerCase()), `${nom} ${hex} est une couleur de vote`);
});

test("C10 : « Calendrier » dans la barre d'onglets, « Le calendrier » en titre de l'écran", async () => {
  const s = lire("app/(onglets)/_layout.tsx");
  assert.match(s, /name="a-venir" options=\{\{ title: LIBELLES\.calendrier, tabBarLabel: etiquette\(LIBELLES\.calendrierOnglet\)/);
  assert.equal((await import("../../../packages/core/src/libelles.js")).LIBELLES.calendrierOnglet, "Calendrier");
});

/* C14 (01/12/2026, « la commune en gris ») est remplacée par l'ADR 0020 (ardoise). Ce qui reste : la commune ne
   reprend aucune couleur de la jauge du budget. */
test("ADR 0020 (remplace C14) : la commune ne reprend aucune couleur de la jauge du budget", async () => {
  const { JAUGE_BUDGET_PAR_MODE } = await import("../src/lib/palette.ts");
  const hex = ECHELONS.ville.toLowerCase();
  const jauge = Object.values(JAUGE_BUDGET_PAR_MODE).flatMap(m => Object.values(m)).map(c => String(c).toLowerCase());
  assert.ok(!jauge.includes(hex), `la commune ${hex} reprend une couleur de la jauge (${jauge.join(", ")})`);
});

/* Porteur (10/12/2026, docs/DESIGN.md § 3.2) : l'ambre est à ΔE 16 de l'orange du groupe DEM. Il ne colore plus aucun
   texte cliquable ; un lien est blanc ou noir, souligné (TYPO.lien). L'ambre reste permis pour les icônes et les filets. */
test("10/12 : aucun texte ne prend l'accent ambre ; les liens textuels passent par TYPO.lien", () => {
  const fichiers = [];
  const parcourir = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) parcourir(p); else if (p.endsWith(".tsx")) fichiers.push(p); } };
  parcourir(path.join(ICI, "../src"));
  const fautes = [];
  for (const f of fichiers) fs.readFileSync(f, "utf8").split("\n").forEach((l, i) => { if (/<Text\b/.test(l) && /couleurs\.accent/.test(l)) fautes.push(`${path.relative(ICI, f)}:${i + 1}`); });
  assert.deepEqual(fautes, []);
  assert.match(lire("lib/theme.ts"), /lien: \{[^}]*textDecorationLine: "underline"/);
});
