/* COCKPIT DU COFFRE (porteur, 09/12/2026, branche feat/obsidian-cockpit). Écrit AVANT les scripts.
 * Sans réseau : fonctions pures et écritures dans un dossier temporaire.
 * Usage : node --test scripts/tests/obsidian-cockpit.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { noteDeTesteur, ecrireTesteurs } from "../sync-testeurs.mjs";
import { lireCatalogue, noteDeSource, ecrireSources } from "../sync-sources.mjs";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "cockpit-"));
const T = { id: "T03", nom: "Martine", appareil: "iPhone 12", niveau_politique: "débutant", date_debut: "2026-12-08", statut: "actif" };

test("testeurs : une note T03-Martine.md, frontmatter YAML attendu", () => {
  const n = noteDeTesteur(T);
  assert.equal(n.fichier, "T03-Martine.md");
  for (const l of ["type: testeur", "id: \"T03\"", "nom: \"Martine\"", "appareil: \"iPhone 12\"", "niveau_politique: \"débutant\"", "date_debut: 2026-12-08", "statut: \"actif\""])
    assert.ok(n.contenu.includes("\n" + l + "\n"), l);
  assert.match(n.contenu, /^---\n/);
});

test("testeurs : un profil sans identifiant valide ou sans nom est refusé, un nom ne crée pas de chemin", () => {
  assert.equal(noteDeTesteur({ ...T, id: "X" }), null);
  assert.equal(noteDeTesteur({ ...T, nom: "" }), null);
  assert.equal(noteDeTesteur({ ...T, nom: "../../etc/Léa" }).fichier, "T03-etc-Lea.md");
});

test("testeurs : réécrit le frontmatter, garde le texte ajouté à la main", () => {
  const d = tmp();
  ecrireTesteurs([T], d);
  const f = path.join(d, "T03-Martine.md");
  fs.writeFileSync(f, fs.readFileSync(f, "utf8") + "\nNote du porteur : appeler jeudi.\n");
  ecrireTesteurs([{ ...T, statut: "en pause" }], d);
  const c = fs.readFileSync(f, "utf8");
  assert.match(c, /\nstatut: "en pause"\n/);
  assert.match(c, /Note du porteur : appeler jeudi\./);
});

const CATALOGUE = `# Catalogue
| Source | Producteur | Adresse | Format | Licence | Fréquence | Statut | Clé de collecte |
|---|---|---|---|---|---|---|---|
| Scrutins publics | Assemblée nationale | https://data.example/scrutins.zip | JSON (zip) | Licence ouverte | quotidienne | Intégrée | scrutins_an |
| Taux de chômage (recensement) | Insee | https://data.example/chomage.csv | CSV | ODbL | annuelle | À intégrer | |
| Sénateurs | Sénat | https://data.example/senat.csv | CSV | Licence ouverte | quotidienne | Intégrée | senateurs |
`;
const JOURNAL = { execute_le: "2026-12-08T17:18:34Z", sources: [{ cle: "scrutins_an", ok: true }, { cle: "senateurs", ok: false, erreur: "délai dépassé" }] };

test("sources : le catalogue se lit ligne par ligne", () => {
  const s = lireCatalogue(CATALOGUE);
  assert.equal(s.length, 3);
  assert.deepEqual(s[0], { source: "Scrutins publics", producteur: "Assemblée nationale", url: "https://data.example/scrutins.zip", format: "JSON (zip)", licence: "Licence ouverte", frequence: "quotidienne", statut: "Intégrée", cle: "scrutins_an" });
});

test("sources : statut et date de dernière collecte lus dans le journal ; un échec devient « En erreur »", () => {
  const [a, b, c] = lireCatalogue(CATALOGUE).map(x => noteDeSource(x, JOURNAL));
  assert.equal(a.fichier, "Assemblee-nationale-Scrutins-publics.md");
  assert.match(a.contenu, /\nstatut: "Intégrée"\n/);
  assert.match(a.contenu, /\nderniere_collecte: 2026-12-08\n/);
  assert.match(b.contenu, /\nstatut: "À intégrer"\n/);
  assert.match(b.contenu, /\nderniere_collecte: null\n/);
  assert.match(c.contenu, /\nstatut: "En erreur"\n/);
  assert.match(c.contenu, /délai dépassé/);
  for (const n of [a, b, c]) assert.match(n.contenu, /\ngenere: true\n/);
});

test("sources : les notes sont réécrites, une source retirée du catalogue disparaît", () => {
  const d = tmp();
  ecrireSources(lireCatalogue(CATALOGUE), JOURNAL, d);
  assert.equal(fs.readdirSync(d).length, 3);
  ecrireSources(lireCatalogue(CATALOGUE).slice(0, 1), JOURNAL, d);
  assert.deepEqual(fs.readdirSync(d), ["Assemblee-nationale-Scrutins-publics.md"]);
});

test("le vrai catalogue (docs/DATA-CATALOG.md) se lit, chaque source a une adresse https et un statut connu", () => {
  const s = lireCatalogue(fs.readFileSync("docs/DATA-CATALOG.md", "utf8"));
  assert.ok(s.length >= 15, `${s.length} sources`);
  for (const x of s) {
    assert.match(x.url, /^https:\/\//, x.source);
    assert.ok(["Intégrée", "À intégrer", "Indisponible", "Refusée"].includes(x.statut), `${x.source} : ${x.statut}`);
  }
});

test("le Kanban de la roadmap : syntaxe du module Kanban, cinq colonnes dans l'ordre", () => {
  const k = fs.readFileSync("docs/obsidian/00-Meta/Roadmap.md", "utf8");
  assert.match(k, /^---\n\s*kanban-plugin: basic\s*\n/);
  const colonnes = [...k.matchAll(/^## (.+)$/gm)].map(m => m[1]);
  assert.deepEqual(colonnes, ["Idées", "Spec en cours", "En dev", "En review", "Fusionné"]);
  assert.ok((k.match(/^- \[[ x]\] /gm) || []).length >= 3);
});
