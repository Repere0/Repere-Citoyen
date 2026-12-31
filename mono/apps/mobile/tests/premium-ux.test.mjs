/* HOTFIX PREMIUM (porteur, 09/12/2026) : ce que le code doit porter. Écrit AVANT le code.
 * Usage : node --test apps/mobile/tests/premium-ux.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ECHELONS } from "../../../packages/data-utils/src/invariants.js";
const R = path.resolve(import.meta.dirname, "..");
const lire = f => fs.readFileSync(path.join(R, f), "utf8");
const lin = c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const L = h => { const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const C = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

/* ── 1. Qui décide : teintes « bijou » (ADR 0020) ── */
test("ADR 0020 : les cinq teintes bijou des échelons", () => {
  assert.deepEqual({ ...ECHELONS }, { ville: "#626a8a", agglo: "#0e7490", dept: "#b45309", region: "#a8409e", france: "#1d1d1f" });
});
test("ADR 0020 : chaque teinte (hors Parlement) tient 4,5:1 sous le blanc et 3:1 sur la carte sombre", () => {
  for (const [k, h] of Object.entries(ECHELONS)) {
    assert.ok(C(h, "#ffffff") >= 4.5, `${k} ${h} sous le blanc : ${C(h, "#ffffff").toFixed(2)}`);
    if (k !== "france") assert.ok(C(h, "#18181b") >= 3, `${k} ${h} sur la carte sombre : ${C(h, "#18181b").toFixed(2)}`);
  }
});
test("cercles : profondeur (anneaux pleins, teinte et ombre) ; chips d'échelon et de sujet sur une ligne qui défile", () => {
  const c = lire("src/ui/cercles-pouvoirs.tsx");
  assert.match(c, /backgroundColor: TEINTES\[e\]/);
  assert.match(c, /OMBRE_ANNEAU/);
  assert.match(c, /<ScrollView \{\.\.\.MARQUE_DEFILEMENT\} horizontal testID="legende-niveaux"/);
  assert.match(lire("src/app/(onglets)/qui-decide.tsx"), /<ScrollView \{\.\.\.MARQUE_DEFILEMENT\} horizontal testID="sujets-qui-decide"/);
});

/* ── 2. Carte de partage ── */
test("carte de partage : fond #18181B, texte blanc ; adresse repere-enq.pages.dev", () => {
  assert.match(lire("src/lib/palette.ts"), /const NUIT_CARTE: Neutres = \{\n  sol: "#18181B", carte: "#27272A", encre: "#FFFFFF"/);
  assert.equal(JSON.parse(lire("app.json")).expo.extra.adressePublique, "https://repere-enq.pages.dev");
});

/* ── 3. Pied de page, lien de la mairie ── */
test("pied de page : un composant, une bordure fine au-dessus ; « Site officiel de la mairie » en lien discret avec une flèche", () => {
  const p = lire("src/ui/pied-de-page.tsx");
  assert.match(p, /borderTopWidth: StyleSheet\.hairlineWidth/);
  assert.match(lire("src/ui/page.tsx"), /<PiedDePage\b/);
  assert.match(lire("src/ui/site-mairie.tsx"), /<LienFleche texte="Site officiel de la mairie"/);
  assert.match(lire("src/app/(onglets)/chez-vous.tsx"), /<SiteMairie insee=/);
});

/* ── 4. Finances, 5. bulle ── */
test("Finances : « Voir les N projets » est un bouton à contour avec une flèche", () => {
  /* 16/12/2026 (porteur, chantier 1) : la ligne fléchée est devenue le bouton de l'aperçu des projets (ui/projets-aides.tsx),
     remonté sous le chiffre héros ; Finances rend cet aperçu. 31/12/2026 (porteur, capture de Gagny) : un vrai bouton
     (BoutonContour, qui porte la flèche), plus une ligne discrète. */
  assert.match(lire("src/ui/projets-aides.tsx"), /<BoutonContour texte=\{`Voir les \$\{liste\.length\}/);
  assert.match(lire("src/ui/ecran-argent.tsx"), /<ApercuProjets liste=\{listeProjets\}/);
});
test("bulle « Votre commune » : bouton contour avec flèche, plus de masse blanche", () => {
  assert.match(lire("src/app/index.tsx"), /<BoutonContour texte=\{`Voir ce qui se passe à \$\{nomRetenue\}`\}/);
});

/* ── 6. Questions au Gouvernement ── */
test("Questions au Gouvernement : onglets au-dessus de l'hémicycle ; délai de 20 s pour l'index (706 Ko)", () => {
  const s = lire("src/app/scrutins.tsx");
  assert.ok(s.indexOf("<Onglets mode={mode} setMode={setMode} />") < s.indexOf("<Hemicycle />"), "les onglets passent avant l'hémicycle");
  assert.match(fs.readFileSync(path.join(R, "../../packages/data-utils/src/client.js"), "utf8"), /chargerQuestionsGouvernementIndex\(\{ delaiMs = 20000 \} = \{\}\)/);
});
