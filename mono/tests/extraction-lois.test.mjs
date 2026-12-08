import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { extraireLoiPdf } from "../scripts/extraction-lois.mjs";
import { genererLot, URL_MISTRAL } from "../scripts/generer_resumes.mjs";

const TEXTE_PDF = `ASSEMBLÉE NATIONALE

PROJET DE LOI

EXPOSÉ DES MOTIFS

Le présent projet de loi explique les règles applicables aux communes et aux habitantes de chaque territoire. ${"Ce texte définit les modalités de mise en œuvre pour les services publics locaux. ".repeat(5)}

PROJET DE LOI
Article 1er
Le code est modifié.`;
const PDF = Buffer.from("%PDF-1.4 mock");

test("l'extraction télécharge un PDF de l'Assemblée, isole l'exposé et écrit le JSON", async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "extraction-lois-"));
  const appels = [];
  const doc = await extraireLoiPdf({
    id: "scrutin_123",
    url: "https://www.assemblee-nationale.fr/dyn/opendata/PRJLANR5L17B1.pdf",
    sortie: path.join(dossier, "scrutin_123.json"),
    fetchImpl: async url => {
      appels.push(url);
      return { ok: true, status: 200, arrayBuffer: async () => PDF };
    },
    pdftotext: async fichier => {
      assert.equal(fs.readFileSync(fichier).toString(), PDF.toString());
      return TEXTE_PDF;
    },
  });
  assert.equal(appels.length, 1);
  assert.match(doc.texte, /^Le présent projet de loi/);
  assert.doesNotMatch(doc.texte, /Article 1er/);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dossier, "scrutin_123.json"), "utf8")), doc);
});

test("l'extraction refuse les URL hors domaine officiel", async () => {
  await assert.rejects(extraireLoiPdf({ id: "scrutin_123", url: "https://exemple.fr/test.pdf", sortie: "ignore.json" }), /Assemblée nationale/);
});

test("le JSON extrait prépare le prompt et atteint un appel Mistral simulé sans publication", async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "pipeline-lois-"));
  const source = {
    id: "DLR5L17N51670",
    texte: "Le texte crée une aide de 1 500 euros pour les communes de moins de 3 500 habitants. Le Gouvernement remet un rapport au Parlement avant le 1er octobre 2027.",
    url: "https://www.assemblee-nationale.fr/dyn/opendata/PRJLANR5L17B1.pdf",
  };
  let requete;
  const fetchSimule = async (url, options) => {
    requete = { url, options };
    return {
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: "Le texte crée une aide de 1 500 euros pour les communes de moins de 3 500 habitants. Le Gouvernement remet un rapport au Parlement avant le 1er octobre 2027." } }] }),
    };
  };
  const compte = await genererLot([source], { essai: true, cle: "cle-de-test-inutilisable", fetchImpl: fetchSimule, sortie: dossier });
  assert.equal(compte[0].ok, true, JSON.stringify(compte[0].erreurs));
  assert.equal(compte[0].dossier, source.id);
  assert.equal(requete.url, URL_MISTRAL);
  assert.match(JSON.parse(requete.options.body).messages[1].content, /1 500 euros/);
  assert.equal(fs.readdirSync(dossier).length, 0, "le mode essai n'écrit aucun brouillon");
});
