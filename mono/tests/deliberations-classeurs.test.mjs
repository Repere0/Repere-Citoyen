/* DÉLIBÉRATIONS PUBLIÉES EN CLASSEUR EXCEL (porteur, 26/12/2026) : Les Lilas (2016-2018) et Rambouillet (2025, 2026), Licence Ouverte, colonnes
 * lues par la sonde en réseau réel du jour. Écrit AVANT le lecteur.
 * Le classeur de Rambouillet porte « Elus présents » : cette colonne n'entre JAMAIS (invariant 8), pas même dans le journal du collecteur. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { deflateRawSync } from "node:zlib";
import { communesIdf, versDecision } from "../scripts/deliberations/scdl.mjs";
import { jourExcel, lireClasseur } from "../scripts/deliberations/classeur.mjs";
import { collecter } from "../scripts/collecte-deliberations.mjs";

const COMMUNES = communesIdf(JSON.parse(fs.readFileSync("scripts/decoupage-idf.json", "utf8")), JSON.parse(fs.readFileSync("scripts/deliberations/siren-idf.json", "utf8")));
const REGISTRE = JSON.parse(fs.readFileSync("scripts/deliberations/sources-idf.json", "utf8"));

/* Un .xlsx minimal, vrai zip : une entrée compressée sur deux, comme dans un fichier d'Excel. */
function zip(fichiers) {
  const corps = [], index = []; let o = 0;
  for (const [i, [nom, texte]] of Object.entries(fichiers).entries()) {
    const n = Buffer.from(nom), brut = Buffer.from(texte), m = i % 2 ? 0 : 8, c = m ? deflateRawSync(brut) : brut;
    const t = Buffer.alloc(30); t.writeUInt32LE(0x04034b50, 0); t.writeUInt16LE(m, 8); t.writeUInt32LE(c.length, 18); t.writeUInt32LE(brut.length, 22); t.writeUInt16LE(n.length, 26);
    const x = Buffer.alloc(46); x.writeUInt32LE(0x02014b50, 0); x.writeUInt16LE(m, 10); x.writeUInt32LE(c.length, 20); x.writeUInt32LE(brut.length, 24); x.writeUInt16LE(n.length, 28); x.writeUInt32LE(o, 42);
    corps.push(t, n, c); index.push(x, n); o += 30 + n.length + c.length;
  }
  const d = Buffer.concat(index), f = Buffer.alloc(22); f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(index.length / 2, 10); f.writeUInt32LE(d.length, 12); f.writeUInt32LE(o, 16);
  return Buffer.concat([...corps, d, f]);
}
const ech = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
function classeur(feuilles) {
  const mots = [], id = s => { let i = mots.indexOf(s); if (i < 0) i = mots.push(s) - 1; return i; };
  const xml = feuilles.map(rs => `<worksheet><sheetData>${rs.map((r, y) => `<row r="${y + 1}">${r.map((v, x) => v === null ? `<c r="${String.fromCharCode(65 + x)}${y + 1}" s="1"/>` : typeof v === "number" ? `<c r="${String.fromCharCode(65 + x)}${y + 1}"><v>${v}</v></c>` : `<c r="${String.fromCharCode(65 + x)}${y + 1}" t="s"><v>${id(v)}</v></c>`).join("")}</row>`).join("")}</sheetData></worksheet>`);
  return zip({ "xl/sharedStrings.xml": `<sst>${mots.map(m => `<si><r><t>${ech(m.slice(0, 3))}</t></r><r><t xml:space="preserve">${ech(m.slice(3))}</t></r></si>`).join("")}</sst>`, ...Object.fromEntries(xml.map((x, i) => [`xl/worksheets/sheet${i + 1}.xml`, x])) });
}
const RAMB = classeur([[["ADMINISTRATION GENERALE", "1. Commande publique"]], [
  ["Collectivité", "SIRET", "Identification de la délibération", "Date", "Code", "Matière", "Objet de la délibération", "Exercie budgétaire", "Type de budget", "Entité exerçant le conbtrôle", "Date de réception", "Elus présents", "Elus votants", "Votes pour", "Votes contre", "Abstentions", "THÉMATIQUE"],
  [null, null, "25030601DCM", 45722, "7.1", "finances locales/décisions budgétaires", "Débat d’orientation budgétaire & avenir", 2025, "Principal", "Sous-Préfecture", 45723, 7777, 8888, 27, 0, 8, "FINANCES"],
  [null, null, 261210, null, "7.3", "finances locales/emprunts", "Ligne sans date", 2026, "Principal", null, null, 7777, 8888, null, null, null, null]]]);
const LILAS = classeur([[["Point\nODJ", "n° délibération", "désignation", "date du Conseil", "Drct°"], [1, "D1/16", "SIFUREP - Modification des statuts", 42417, "DGS"]]]);

async function lancer(jeux, sources) {
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "delib-classeur-"));
  const lire = async (url, o) => {
    const jeu = /datasets\/([^/?]+)\/$/.exec(url)?.[1];
    if (jeu) return { page: `https://www.data.gouv.fr/datasets/${jeu}/`, license: jeux[jeu].licence === undefined ? "lov2" : jeux[jeu].licence, resources: [...(jeux[jeu].annexe ? [{ format: "xlsx", url: "f:annexe" }] : []), { format: jeux[jeu].csv ? "csv" : "xlsx", url: "f:" + jeu }] };
    if (url === "f:annexe") return classeur([[["autre", "tableau"], ["a", "b"]]]);
    const j = jeux[url.slice(2)]; if (j.csv) return j.csv;
    assert.ok(o?.octets, "un classeur se lit en octets"); return j.xlsx;
  };
  try {
    const b = await collecter({ registre: { sources }, communes: COMMUNES, lire, sortie, jour: "2026-12-26", decouvrirDatagouv: false });
    return { b, fichiers: Object.fromEntries(fs.readdirSync(sortie).map(f => [f, fs.readFileSync(path.join(sortie, f), "utf8")])) };
  } finally { fs.rmSync(sortie, { recursive: true }); }
}
const source = jeu => { const s = REGISTRE.sources.find(s => s.jeu === jeu); assert.ok(s, `${jeu} au registre`); return s; };

test("Rambouillet, classeur : objet, date, voix ; ni élus présents ni élus votants, dans aucun fichier produit", async () => {
  const jeu = "deliberations-du-conseil-municipal-de-rambouillet-2025", { b, fichiers } = await lancer({ [jeu]: { xlsx: RAMB } }, [source(jeu)]);
  assert.deepEqual(b.erreurs, []);
  const [d, ...reste] = JSON.parse(fichiers["78.json"]).decisions; assert.equal(reste.length, 0, "la ligne sans date est écartée");
  assert.deepEqual([d.insee, d.date, d.numero, d.sujet, d.matiere], ["78517", "2025-03-06", "25030601DCM", "Débat d’orientation budgétaire & avenir", "finances locales/décisions budgétaires"]);
  assert.deepEqual(d.vote, { pour: 27, contre: 0, abstention: 8 });
  for (const [f, t] of Object.entries(fichiers)) { assert.doesNotMatch(t, /7777|8888/, f); assert.doesNotMatch(t, /pr[ée]sents|votants/i, f); }
});

test("Les Lilas, classeur : numéro, objet et date du registre, rattachés à la commune", async () => {
  const jeu = "deliberations-2016", { b, fichiers } = await lancer({ [jeu]: { xlsx: LILAS, licence: "fr-lo", annexe: true } }, [source(jeu)]);
  assert.deepEqual(b.erreurs, [], "une annexe sans les colonnes ne fait pas perdre le registre");
  assert.deepEqual(JSON.parse(fichiers["93.json"]).licences, { 93045: ["Licence Ouverte"] });
  assert.deepEqual(JSON.parse(fichiers["77.json"]).licences, {});
  const [d] = JSON.parse(fichiers["93.json"]).decisions;
  assert.deepEqual([d.insee, d.siret, d.date, d.numero, d.sujet, d.vote], ["93045", "219300456", "2016-02-17", "D1/16", "SIFUREP - Modification des statuts", null]);
});

test("aucune colonne de présence ne peut être inscrite au registre", () => {
  for (const s of REGISTRE.sources.filter(s => s.colonnes)) for (const [k, v] of Object.entries(s.colonnes)) {
    assert.match(k, /^(delib_id|delib_date|delib_objet|delib_matiere_nom|vote_pour|vote_contre|vote_abstention)$/);
    assert.doesNotMatch(v, /pr[ée]sen|absent|pouvoir|votant|effectif/i, `${s.jeu} : ${v}`);
  }
});

test("Roissy-en-Brie : « 2019/06/24 » est une date sans ambiguïté", async () => {
  assert.equal(versDecision({ coll_siret: "21770390900010", delib_id: "63_2019", delib_date: "2019/06/24", delib_objet: "Tableau des effectifs" }, {}).date, "2019-06-24");
  assert.equal(versDecision({ delib_id: "1", delib_date: "2019/24/06", delib_objet: "x" }, {}), null, "mois impossible : ligne écartée");
  const jeu = "deliberations-du-conseil-municipal-du-24-juin-2019";
  const { fichiers } = await lancer({ [jeu]: { csv: "COLL_NOM,COLL_SIRET,DELIB_ID,DELIB_DATE,DELIB_MATIERE_CODE,DELIB_MATIERE_NOM,DELIB_OBJET\nCommune de Roissy-en-Brie,21770390900010,63_2019,2019/06/24,4.1,création de poste,Tableau des effectifs" } }, [source(jeu)]);
  assert.equal(JSON.parse(fichiers["77.json"]).decisions[0].insee, "77390");
});

test("un fichier qui n'est pas un classeur est une erreur notée, jamais une sortie vide silencieuse", async () => {
  const jeu = "deliberations-2016", { b } = await lancer({ [jeu]: { xlsx: Buffer.from("<html>erreur</html>") } }, [source(jeu)]);
  assert.equal(b.erreurs.length, 1);
});

test("dates d'Excel : seulement de 2000 à l'année en cours ; un classeur daté depuis 1904 est refusé", () => {
  assert.equal(jourExcel(45722), "2025-03-06"); assert.equal(jourExcel(45722.75), "2025-03-06");
  for (const n of [0, 2025, 20250306, 79999, NaN]) assert.equal(jourExcel(n), "", String(n));
  assert.throws(() => lireClasseur(zip({ "xl/workbook.xml": '<workbook><workbookPr date1904="1"/></workbook>', "xl/worksheets/sheet1.xml": "<worksheet/>" })), /1904/);
});

test("un classeur abîmé ou démesuré ne bloque pas la collecte", () => {
  const debut = Date.now(), feuille = x => zip({ "xl/worksheets/sheet1.xml": x });
  lireClasseur(feuille("<row>".repeat(200000))); lireClasseur(feuille("<row>" + "<c r=\"A1\"><v>".repeat(100000)));
  assert.deepEqual(lireClasseur(feuille('<row r="1"><c r="ZZZZZ1"><v>1</v></c><c r="B1"><v>2</v></c></row>'))[0][0].length, 2, "colonne démesurée ignorée");
  assert.throws(() => lireClasseur(feuille("x".repeat(3e6))));
  assert.ok(Date.now() - debut < 3000, `${Date.now() - debut} ms`);
});

test("une source du registre marquée siren_seul garde la règle des sources découvertes : le SIREN et le nom, et vingt décisions", async () => {
  const jeu = "deliberations-du-conseil-municipal-5", s = source(jeu), tete = "COLL_NOM,COLL_SIRET,DELIB_ID,DELIB_DATE,DELIB_OBJET\n";
  const lignes = (nom, n) => tete + Array.from({ length: n }, (_, i) => `${nom},21940059500019,2017-${i},2017-03-30,Objet ${i}`).join("\n");
  const compte = async csv => JSON.parse((await lancer({ [jeu]: { csv } }, [s])).fichiers["94.json"]).decisions.length;
  assert.equal(await compte(lignes("Le Plessis-Trévise", 25)), 25);
  assert.equal(await compte(lignes("Autre ville", 25)), 0);
  assert.equal(await compte(lignes("Le Plessis-Trévise", 5)), 0);
});

test("Villejuif et Le Pré-Saint-Gervais : la commune vient du registre, le nom écrit par la source ne la dit pas (essai réel du 26/12/2026)", async () => {
  for (const [jeu, insee, f, nom] of [["deliberations-23", "94076", "94.json", "Actes_Instances_Ville"], ["deliberations-de-la-ville-du-pre-saint-gervais-sur-la-periode-2003-2021", "93061", "93.json", "Ville du Pré-Saint-Gervais"]]) {
    const { fichiers } = await lancer({ [jeu]: { csv: `COLL_NOM,COLL_SIRET,DELIB_ID,DELIB_DATE,DELIB_OBJET\n${nom},,1,2021-03-30,Objet` } }, [source(jeu)]);
    assert.equal(JSON.parse(fichiers[f]).decisions[0]?.insee, insee, jeu);
  }
});

test("sans licence déclarée, rien n'est publié : jeu par jeu, sans exception, et la commune est notée (porteur, 26/12/2026)", async () => {
  const SCDL = ["delib_id", "delib_date", "delib_objet"].map(name => ({ name })), jeu = (dataset_id, license) => ({ dataset_id, fields: SCDL, metas: { default: { license } } });
  const catalogues = { "lisses.example": [jeu("2025", null)], "cachan.example": [jeu("ancien", "Licence Ouverte"), jeu("2026", null)] };
  const lire = async url => {
    const h = new URL(url).hostname;
    if (url.includes("/datasets?")) return { total_count: catalogues[h].length, results: catalogues[h] };
    const id = /datasets\/([^/]+)\/exports/.exec(url)[1]; return [{ delib_id: id, delib_date: "2025-01-02", delib_objet: "Objet " + id }];
  };
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "delib-licence-"));
  try {
    const b = await collecter({ registre: { sources: [{ type: "opendatasoft", domaine: "lisses.example", insee: "91340" }, { type: "opendatasoft", domaine: "cachan.example", insee: "94016" }] }, communes: COMMUNES, lire, sortie, jour: "2026-12-26", decouvrirDatagouv: false });
    assert.deepEqual(b.communes, ["94016"]);
    const f = d => JSON.parse(fs.readFileSync(path.join(sortie, d + ".json"), "utf8"));
    assert.deepEqual([f("91").decisions.length, f("91").sans_licence], [0, ["91340"]]);
    assert.deepEqual([f("94").decisions.map(d => d.numero), f("94").sans_licence], [["ancien"], ["94016"]]);
    assert.equal(b.parSource[0].rejets.sans_licence, 1);
  } finally { fs.rmSync(sortie, { recursive: true }); }
});
