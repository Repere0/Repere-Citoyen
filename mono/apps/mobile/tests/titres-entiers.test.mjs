/* « AUCUN TITRE TRONQUÉ SANS BOUTON LIRE TOUT » (refus 13, porteur, 27/12/2026). Limiter un texte en lignes n'est permis que dans les fichiers ci-dessous :
 * les deux composants qui portent « Lire tout », et de courts libellés de navigation ou de graphique. Le rendu est mesuré par troncature-partout-web.mjs ;
 * ce contrôle-ci voit aussi les écrans dont les données manquent au dépôt (Sénat, délibérations, questions). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const SRC = path.join(import.meta.dirname, "..", "src");
const PERMIS = { "ui/titre-depliable.tsx": "Lire tout", "ui/repliable.tsx": "Lire", "ui/stitch.tsx": 0, "ui/retour.tsx": 0, "ui/infographie.tsx": 0, "ui/visuels.tsx": 0, "ui/senat.tsx": 0, "app/scrutins.tsx": 0, "app/(onglets)/_layout.tsx": 0 };
const fichiers = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? fichiers(path.join(d, e.name)) : /\.tsx$/.test(e.name) ? [path.join(d, e.name)] : []);
test("refus 13 : aucun nouveau texte limité en lignes sans « Lire tout »", () => {
  const vus = fichiers(SRC).map(f => [path.relative(SRC, f).split(path.sep).join("/"), fs.readFileSync(f, "utf8")]).filter(([f, s]) => !/partage/.test(f) && /numberOfLines=\{/.test(s));
  assert.deepEqual(vus.map(([f]) => f).filter(f => !(f in PERMIS)), [], "texte limité en lignes : passer par TitreDepliable");
  for (const [f, s] of vus) { if (PERMIS[f]) assert.ok(s.includes(PERMIS[f]), `${f} : le bouton a disparu`); else assert.ok((s.match(/numberOfLines=\{/g) || []).length <= 2, `${f} : une limite de plus`); }
});
