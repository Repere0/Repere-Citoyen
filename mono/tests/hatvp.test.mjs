/* ADR 0047 (28/12/2026) : l'adresse d'une page, jamais le contenu ; « non trouvé », jamais « non déclaré » ; jamais la page d'un autre. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { lireListe, rapprocher } from "../scripts/collecte-hatvp.mjs";

const TETE = "civilite;prenom;nom;classement;type_mandat;qualite;type_document;departement;date_publication;date_depot;nom_fichier;url_dossier;open_data;statut_publication;id_origine;url_photo";
const ligne = (prenom, nom, mandat, page, id = "", statut = "Livrée") => `M.;${prenom};${nom};x;${mandat};Q;dsp;77;2026-01-02;2026-01-01;f.pdf;/pages_nominatives/${page};f.xml;${statut};${id};https://photo`;
const CSV = "\uFEFF" + [TETE, ligne("Ana", "DUPONT", "depute", "dupont-ana-1", "101"), ligne("Ana", "DUPONT", "depute", "dupont-ana-1", "101", "En cours"), ligne("Léo", "MARTIN (GIRONDE)", "depute", "martin-(gironde)-leo-2", "102"),
  ligne("Iñaki", "ECHA", "depute", "echa-iñaki-3", "103"), ligne("Élise", "BORNE", "depute", "borne-elise"), ligne("Zoé", "AUTRE", "depute", "autre-zoe", "105"), ligne("Paul", "DOUBLE", "depute", "double-paul-1"), ligne("Paul", "DOUBLE", "depute", "double-paul-2"),
  ligne("Maire", "SEUL", "commune", "seul-maire", "106"), ligne("Marc", "SENAT", "senateur", "senat-marc", "12345X")].join("\r\n");
const p = (cle, id, prenom, nom) => ({ cle, id, prenom, nom });

test("seuls le nom, le mandat, l'identifiant et la page sont lus : ni type, ni statut, ni date, ni photo", () => {
  for (const x of lireListe(CSV)) assert.deepEqual(Object.keys(x).sort(), ["id", "mandat", "nom", "page", "prenom"]);
  assert.equal(lireListe(CSV).some(x => x.nom === "SEUL"), false, "un maire n'est pas rapproché");
  assert.throws(() => lireListe(CSV.replace("id_origine", "autre")), /colonne absente/);
});
test("par l'identifiant et le même nom ; sans identifiant, par le nom exact ; jamais au hasard", () => {
  const { pages, bilan } = rapprocher(lireListe(CSV), "depute", [p("A", "101", "Ana", "Dupont"), p("B", "102", "Léo", "Martin (Gironde)"), p("C", "103", "Iñaki", "Echa"), p("D", "104", "Elise", "Borne"),
    p("E", "105", "Zoé", "Différente"), p("F", "106", "Paul", "Double"), p("G", "107", "Marc", "Senat")]);
  assert.deepEqual(rapprocher(lireListe(CSV), "depute", [p("X", "999", "Ana", "Dupont")]).pages, { X: "" }, "même nom, autre identifiant : une autre personne");
  assert.deepEqual(pages, { A: "dupont-ana-1", B: "martin-(gironde)-leo-2", C: "echa-iñaki-3", D: "borne-elise", E: "", F: "" });
  assert.deepEqual(bilan, { total: 7, id: 3, nom: 1, sans: 1, refus: 2 });
  assert.deepEqual(rapprocher(lireListe(CSV), "depute", [p("D", "1", "Élise", "Borne"), p("H", "2", "Elise", "Borne")]).pages, { D: "", H: "" }, "deux homonymes : aucun lien");
});
test("le fichier publié ne contient que des adresses", { skip: !fs.existsSync(new URL("../data/hatvp.json", import.meta.url)) }, () => {
  const f = JSON.parse(fs.readFileSync(new URL("../data/hatvp.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(f).filter(k => k !== "senateurs").sort(), ["deputes", "genere_le", "source", "v"]);
  assert.ok(f.source.producteur && f.source.licence && f.source.maj && f.source.url);
  for (const m of ["deputes", "senateurs"]) for (const [id, page] of Object.entries(f[m] || {})) { assert.match(id, /^(PA\d+|\d+[A-Z])$/); assert.match(page, /^[\p{L}0-9()'._-]*$/u); }
});
