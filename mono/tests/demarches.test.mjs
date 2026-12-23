/* LES DÉMARCHES DE L'ÉTAT (22/12/2026) : lecture du fichier de la DINUM (« Vos démarches essentielles »), colonnes et
   valeurs relevées sur le runner le 22/12/2026 (mono/scripts/sonde-demarches.mjs). Rien d'inventé, rien de noté. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { lireDemarches, lireOds, edition, MINIMUM } from "../scripts/collecte-demarches.mjs";
import { filtrerDemarches, statutDemarche } from "../packages/core/src/demarches.js";

const TETE = ["Nom Démarche", "ID Démarche", "Périmètre Ministériel (AC/SG)", "Ministère politique", "Réf Administration", "Statut En ligne", "Categories Usagers", "Volumétrie Totale",
  "Volumétrie En Ligne", "% Recours au Numérique", "Note Satisfaction", "Prise en compte Handicap", "Taux audit RGAA", "Date Publication Déclaration", "Note Clarté Langage", "Niveau Autonomie", "FranceConnect", "Score DLNUF", "URL Démarche"];
const ligne = (nom, id, statut, usagers, fc, url) => [nom, id, "Justice", "Ministère", "DSJ", statut, usagers, "10", "5", "50 %", "8,1", "Totale", "100 %", "", "8", "89 %", fc, "2", url];
const FEUILLE = [TETE, ligne("Études en France", "1679", "Oui", "Particulier", "FranceConnect +", "https://etudes.gouv.fr/"),
  ligne("Aide aux associations", "12", "Partiel", "Entreprise, Association", "Non", "https://asso.gouv.fr"),
  ligne("Sans adresse", "13", "Non", "Particulier", "–", ""), ligne("Adresse non sûre", "14", "Oui", "Particulier", "–", "http://vieux.gouv.fr")];

test("lecture : chaque champ est recopié ; ni note, ni volume, ni classement ; une adresse absente ou non sûre écarte la ligne et se compte", () => {
  const { demarches, ecartees } = lireDemarches(FEUILLE);
  assert.deepEqual(demarches.map(d => d.nom), ["Aide aux associations", "Études en France"]);
  assert.deepEqual(demarches[1], { id: "1679", nom: "Études en France", domaine: "Justice", usagers: ["Particulier"], statut: "Oui", fc: true, url: "https://etudes.gouv.fr/" });
  assert.equal(demarches[0].fc, false);
  assert.equal(ecartees, 2);
  assert.doesNotMatch(JSON.stringify(demarches), /8,1|89 %|satisfaction/i);
});

test("une colonne renommée arrête la lecture en la nommant : jamais une table muette", () => {
  const t = [TETE.map(x => (x === "URL Démarche" ? "Lien" : x)), ...FEUILLE.slice(1)];
  assert.throws(() => lireDemarches(t), /URL Démarche/);
  assert.ok(MINIMUM >= 150);
});

test("l'édition est lue dans le titre de la ressource, jamais déduite de la date du jour", () => {
  assert.equal(edition("Observatoire 2 - édition 15 (octobre-2026)"), "octobre 2026");
  assert.equal(edition("Observatoire"), null);
});

test("ODS : cellules répétées, vides et liens lus sur un vrai fichier compressé", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "ods-")), f = path.join(d, "x.ods");
  const xml = `<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><table:table table:name="T_VDE"><table:table-row><table:table-cell><text:p>A &amp; B</text:p></table:table-cell><table:table-cell table:number-columns-repeated="2"/><table:table-cell><text:p>fin</text:p></table:table-cell></table:table-row></table:table></office:document-content>`;
  execFileSync("python3", ["-I", "-c", "import sys,zipfile; zipfile.ZipFile(sys.argv[1],'w').writestr('content.xml',sys.argv[2])", f, xml]);
  assert.deepEqual(lireOds(f), [["A & B", "", "", "fin"]]);
});

test("recherche et public : règle de la recherche de Repère, ordre alphabétique gardé", () => {
  const { demarches } = lireDemarches(FEUILLE);
  assert.deepEqual(filtrerDemarches(demarches, { saisie: "etude" }).map(d => d.id), ["1679"]);
  assert.deepEqual(filtrerDemarches(demarches, { saisie: "", pour: "pro" }).map(d => d.id), ["12"]);
  assert.deepEqual(filtrerDemarches(demarches, { saisie: "", pour: "particulier" }).map(d => d.id), ["1679"]);
  assert.equal(filtrerDemarches(null, {}).length, 0);
});

test("statut : dit en mots simples ; une valeur inconnue se tait au lieu d'être devinée", () => {
  assert.equal(statutDemarche("Oui"), "En ligne");
  assert.equal(statutDemarche("Partiel"), "En partie en ligne");
  assert.equal(statutDemarche("Non"), "Pas encore en ligne");
  assert.equal(statutDemarche("À venir"), null);
  assert.equal(statutDemarche("autre"), null);
});
