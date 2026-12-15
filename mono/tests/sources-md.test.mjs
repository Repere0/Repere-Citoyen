/* docs/SOURCES.md EST À JOUR (porteur, 15/12/2026, V8 1.4). Écrit AVANT le générateur.
 * Propriétés : le fichier est exactement ce que scripts/sync-sources.mjs produit depuis le catalogue et les décisions
 * (un oubli de régénération est refusé, avec la commande à lancer) ; chaque source du catalogue y figure ; les quatre
 * décisions du porteur y sont ; aucun champ du jour (date de collecte, « En erreur ») n'y entre. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { lireCatalogue, sourcesMd } from "../../scripts/sync-sources.mjs";

const RACINE = path.resolve("..");
const lire = f => fs.readFileSync(path.join(RACINE, f), "utf8");

test("docs/SOURCES.md est celui que génère scripts/sync-sources.mjs (sinon : node scripts/sync-sources.mjs)", () => {
  const attendu = sourcesMd(lireCatalogue(lire("docs/DATA-CATALOG.md")), lire("docs/SOURCES-DECISIONS.md"));
  assert.ok(fs.existsSync(path.join(RACINE, "docs/SOURCES.md")), "docs/SOURCES.md absent : lancer node scripts/sync-sources.mjs");
  assert.equal(lire("docs/SOURCES.md"), attendu, "docs/SOURCES.md n'est pas à jour : lancer node scripts/sync-sources.mjs depuis la racine");
});

test("chaque source du catalogue y figure ; les décisions HATVP, subventions, marchés publics et ODbL aussi", () => {
  const md = lire("docs/SOURCES.md");
  const absentes = lireCatalogue(lire("docs/DATA-CATALOG.md")).filter(s => !md.includes(`| ${s.source} |`)).map(s => s.source);
  assert.deepEqual(absentes, []);
  for (const motif of [/HATVP.*invariant 8.*V2 après ADR spécifique/, /Subventions.*hétérogènes.*V2/, /Marchés publics.*reporté.*agrégation/, /ODbL[\s\S]*relecture juridique/])
    assert.match(md, motif);
});

test("aucun champ du jour : ni date de dernière collecte, ni « En erreur »", () => {
  const md = sourcesMd(lireCatalogue(lire("docs/DATA-CATALOG.md")), "");
  assert.doesNotMatch(md, /En erreur|derniere_collecte|\d{4}-\d{2}-\d{2}T/);
});

test("une cellule échappe la barre oblique inverse AVANT la barre verticale (alerte CodeQL du 15/12/2026)", () => {
  /* « a\|b » non échappé correctement fermait la cellule : la barre oblique de la donnée échappait la barre ajoutée. */
  const md = sourcesMd([{ source: "a\\|b", producteur: "P", url: "u", format: "f", licence: "l", frequence: "q", statut: "Intégrée", cle: "" }], "");
  const ligne = md.split("\n").find(l => l.startsWith("| a"));
  const cellules = ligne.replace(/\\\\/g, "").replace(/\\\|/g, "").split("|").length - 2;
  assert.equal(cellules, 6, `la ligne a ${cellules} cellules au lieu de 6 : ${ligne}`);
});
