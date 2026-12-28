/* DÉLIBÉRATIONS : RATTACHEMENT PAR SIREN ET DÉCOUVERTE ÉLARGIE (porteur, 15/12/2026, V8 1.5). Écrit AVANT le code.
 * Mesuré : 10 communes couvertes. La découverte sur data.gouv.fr ne gardait que les jeux dont la zone est en Île-de-France
 * (beaucoup de jeux n'ont pas de zone) ; le catalogue fédéré d'Opendatasoft n'était pas interrogé.
 * Propriétés :
 *   1. chaque commune d'Île-de-France du découpage a son SIREN (paquet officiel), unique ;
 *   2. le SIREN de coll_siret rattache exactement ; un homonyme hors d'Île-de-France n'est jamais rattaché par son nom
 *      quand la source est une découverte élargie (rattachement par SIREN SEUL) ;
 *   3. un jeu data.gouv.fr sans zone, et un jeu du catalogue fédéré d'Opendatasoft, sont lus et rattachés par SIREN ;
 *   4. les découvertes sont bornées (nombre de jeux lus) et comptées dans le bilan. Aucun réseau (lecture simulée). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { rattacher, communesIdf } from "../scripts/deliberations/scdl.mjs";
import { collecter } from "../scripts/collecte-deliberations.mjs";

const DECOUPAGE = JSON.parse(fs.readFileSync("scripts/decoupage-idf.json", "utf8"));
const SIRENS = JSON.parse(fs.readFileSync("scripts/deliberations/siren-idf.json", "utf8"));
const COMMUNES = communesIdf(DECOUPAGE, SIRENS);
const sirenDe = insee => Object.entries(SIRENS.communes).find(([, c]) => c === insee)[0];

test("chaque commune d'Île-de-France du découpage a un SIREN de 9 chiffres, et aucun SIREN n'est partagé", () => {
  const codes = Object.values(SIRENS.communes);
  const manquantes = DECOUPAGE.communes.map(c => c.codeInsee).filter(c => !codes.includes(c));
  assert.deepEqual(manquantes, []);
  assert.equal(new Set(codes).size, codes.length);
  assert.ok(Object.keys(SIRENS.communes).every(s => /^\d{9}$/.test(s)));
  assert.equal(sirenDe("91228"), "200083525", "Évry-Courcouronnes : le SIREN de son propre jeu SCDL (200 083 525 00010)");
});

test("rattacher : le SIREN de coll_siret passe d'abord, même quand le nom est écrit autrement", () => {
  const l = { coll_nom: "Mairie d'Evry Courcouronnes (91)", coll_siret: "20008352500010" };
  assert.deepEqual(rattacher(l, COMMUNES), { insee: "91228", dep: "91", nom: "Évry-Courcouronnes" });
});

test("rattacher par SIREN seul : un homonyme hors d'Île-de-France n'est jamais rattaché par son nom", () => {
  const reunion = { coll_nom: "Saint-Denis", coll_siret: "21974411600019" };
  assert.equal(rattacher(reunion, COMMUNES, null, { sirenSeul: true }), null);
  const vrai = { coll_nom: "Saint-Denis", coll_siret: sirenDe("93066") + "00011" };
  assert.equal(rattacher(vrai, COMMUNES, null, { sirenSeul: true }).insee, "93066");
});

test("collecter : un jeu data.gouv.fr sans zone et un jeu du catalogue fédéré d'Opendatasoft, rattachés par SIREN seul", async () => {
  const sCachan = sirenDe("94016"), sVanves = sirenDe("92075");
  const reponses = {
    /* data.gouv.fr : un jeu sans zone (lu), un jeu hors Île-de-France par sa zone (jamais lu) */
    "https://www.data.gouv.fr/api/1/datasets/?schema=scdl%2Fdeliberations&page_size=100&page=1": { data: [
      { slug: "delib-sans-zone", spatial: null },
      { slug: "delib-loire", spatial: { zones: ["fr:commune:44162"] } },
    ] },
    "https://www.data.gouv.fr/api/1/datasets/delib-sans-zone/": { resources: [{ format: "csv", url: "https://static/sans-zone.csv" }], license: "fr-lo", page: "https://www.data.gouv.fr/datasets/delib-sans-zone/" },
    /* 20 décisions de Vanves : le seuil des sources découvertes (MIN_DECOUVERTE) est atteint. */
    "https://static/sans-zone.csv": "COLL_NOM;COLL_SIRET;DELIB_ID;DELIB_DATE;DELIB_OBJET\n" + Array.from({ length: 20 }, (_, i) => `Vanves;${sVanves}00012;V${i};2026-03-01;Budget ${i}\n`).join("") + "Saint-Denis;21974411600019;R1;2026-03-02;Homonyme de La Réunion\n",
    /* Opendatasoft, catalogue fédéré : un jeu SCDL de Cachan, un jeu sans colonnes SCDL (jamais exporté) */
    "https://data.opendatasoft.com/api/explore/v2.1/catalog/datasets?where=%22d%C3%A9lib%C3%A9rations%22&limit=100&offset=0": { total_count: 2, results: [
      { dataset_id: "delib-cachan@cachan", fields: [{ name: "coll_nom" }, { name: "coll_siret" }, { name: "delib_id" }, { name: "delib_date" }, { name: "delib_objet" }] },
      { dataset_id: "autre@ailleurs", fields: [{ name: "titre" }] },
    ] },
    "https://data.opendatasoft.com/api/explore/v2.1/catalog/datasets/delib-cachan@cachan": { metas: { default: { license: "Open Database License (ODbL)" } } },
    "https://data.opendatasoft.com/api/explore/v2.1/catalog/datasets/delib-cachan@cachan/exports/json":
      Array.from({ length: 20 }, (_, i) => ({ coll_nom: "Ville de Cachan", coll_siret: sCachan + "00017", delib_id: "C" + i, delib_date: "2026-02-10", delib_objet: "Tarifs " + i })),
  };
  const lus = [];
  const lire = async url => { lus.push(url); if (!(url in reponses)) throw new Error("404 " + url); return reponses[url]; };
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "delib-siren-"));
  const bilan = await collecter({ registre: { sources: [] }, communes: COMMUNES, lire, sortie, jour: "2026-12-15", decouvrirDatagouv: true, decouvrirHub: true });
  assert.deepEqual(bilan.communes.sort(), ["92075", "94016"]);
  assert.ok(!lus.some(u => u.includes("delib-loire")), "un jeu hors Île-de-France par sa zone n'est jamais lu");
  assert.ok(!lus.some(u => u.includes("autre@ailleurs/exports")), "un jeu sans colonnes SCDL n'est jamais exporté");
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(sortie, "94.json"), "utf8")).licences, { 94016: ["Open Database License (ODbL)"] }, "la licence d'un jeu du catalogue commun est lue dans sa fiche");
  const d93 = JSON.parse(fs.readFileSync(path.join(sortie, "93.json"), "utf8"));
  assert.equal(d93.decisions.length, 0, "l'homonyme de La Réunion n'est pas rattaché à Saint-Denis (93)");
  const meta = JSON.parse(fs.readFileSync(path.join(sortie, "meta.json"), "utf8"));
  assert.ok(meta.par_source.some(s => s.source === "delib-sans-zone" && s.decouvert === "sans-zone" && s.rejets.non_rattachee === 1));
  assert.ok(meta.par_source.some(s => s.source === "data.opendatasoft.com/delib-cachan@cachan" && s.decouvert === "hub" && s.decisions === 20));
});

test("les découvertes sont bornées : au plus MAX_DECOUVERTES jeux lus par voie", async () => {
  const data = Array.from({ length: 100 }, (_, i) => ({ slug: `jeu-${i}`, spatial: null }));
  const lire = async url => {
    if (url.includes("datasets/?schema")) return { data, next_page: url.endsWith("page=1") ? "x" : null };
    throw new Error("404 " + url);
  };
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "delib-borne-"));
  const bilan = await collecter({ registre: { sources: [] }, communes: COMMUNES, lire, sortie, jour: "2026-12-15", decouvrirDatagouv: true, decouvrirHub: false, maxDecouvertes: 30 });
  assert.equal(bilan.parSource.filter(s => s.decouvert === "sans-zone").length, 30);
});

test("recherche plein texte data.gouv.fr : jeux sans schéma lus seulement avec une licence déclarée, rattachés par SIREN", async () => {
  /* Mesuré le 15/12/2026 : des communes d'Île-de-France publient des délibérations sans étiquette de schéma SCDL
     (Les Lilas), d'autres sans licence (Chelles, Méry-sur-Marne : « License Not Specified »). Règle du porteur :
     aucune source sans licence vérifiée. */
  const sLilas = sirenDe("93045");
  const ligne = s => "COLL_NOM;COLL_SIRET;DELIB_ID;DELIB_DATE;DELIB_OBJET\n" + Array.from({ length: 20 }, (_, i) => `Les Lilas;${s}00010;L${i};2021-03-01;Budget ${i}\n`).join("");
  const reponses = {
    "https://www.data.gouv.fr/api/1/datasets/?schema=scdl%2Fdeliberations&page_size=100&page=1": { data: [] },
    "https://www.data.gouv.fr/api/1/datasets/?q=d%C3%A9lib%C3%A9rations&page_size=100&page=1": { data: [
      { slug: "delib-lilas", license: "lov2", spatial: null },
      { slug: "delib-chelles", license: "notspecified", spatial: { zones: ["fr:commune:77108"] } },
      { slug: "delib-ailleurs", license: "lov2", spatial: { zones: ["fr:commune:31555"] } },
    ] },
    "https://www.data.gouv.fr/api/1/datasets/delib-lilas/": { resources: [{ format: "csv", url: "https://static/lilas.csv" }], license: "lov2", page: "https://www.data.gouv.fr/datasets/delib-lilas/" },
    "https://static/lilas.csv": ligne(sLilas),
    "https://www.data.gouv.fr/api/1/datasets/delib-chelles/": { resources: [{ format: "csv", url: "https://static/chelles.csv" }] },
    "https://static/chelles.csv": ligne(sirenDe("77108")),
  };
  const lus = [];
  const lire = async url => { lus.push(url); if (!(url in reponses)) throw new Error("404 " + url); return reponses[url]; };
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "delib-texte-"));
  const bilan = await collecter({ registre: { sources: [] }, communes: COMMUNES, lire, sortie, jour: "2026-12-15", decouvrirDatagouv: true, decouvrirHub: false, decouvrirTexte: true });
  assert.deepEqual(bilan.communes, ["93045"], "Les Lilas seulement");
  assert.ok(!lus.some(u => u.includes("delib-chelles")), "un jeu sans licence déclarée n'est jamais lu");
  assert.ok(!lus.some(u => u.includes("delib-ailleurs")), "un jeu dont la zone est hors d'Île-de-France n'est jamais lu");
  const meta = JSON.parse(fs.readFileSync(path.join(sortie, "meta.json"), "utf8"));
  assert.ok(meta.par_source.some(s => s.source === "delib-lilas" && s.decouvert === "texte" && s.licence === "lov2"));
});

test("source découverte : le SIREN ET le nom doivent désigner la même commune (SIRET erroné d'un agrégateur hors Île-de-France)", () => {
  /* Mesuré le 15/12/2026 : le jeu du GIP RECIA (collectivités du Centre-Val de Loire) rattachait 7 décisions à Paris par
     SIREN. Une commune du Centre ne publie pas les délibérations de Paris : le SIRET de la source est faux. */
  const sParis = sirenDe("75056");
  assert.equal(rattacher({ coll_nom: "Commune de Vierzon", coll_siret: sParis + "00017" }, COMMUNES, null, { sirenSeul: true }), null);
  assert.equal(rattacher({ coll_nom: "Ville de Paris", coll_siret: sParis + "00017" }, COMMUNES, null, { sirenSeul: true }).insee, "75056");
  assert.equal(rattacher({ coll_nom: "MAIRIE DE ROSNY SOUS BOIS", coll_siret: sirenDe("93064") + "00011" }, COMMUNES, null, { sirenSeul: true }).insee, "93064");
  /* Hors découverte, le SIREN seul suffit toujours (registre vérifié à la main). */
  assert.equal(rattacher({ coll_nom: "Commune de Vierzon", coll_siret: sParis + "00017" }, COMMUNES).insee, "75056");
});

test("source découverte : une commune n'est retenue qu'avec au moins 20 décisions dans la source (lignes de test d'un agrégateur)", async () => {
  /* Mesuré le 15/12/2026, lu dans la source : le jeu du GIP RECIA porte 7 lignes « VILLE DE PARIS » au SIRET de Paris,
     dont « TEST ME », « TESTME », « 2026_06_TEST » et deux décisions d'autres communes (« Lotissement Les Prairies du Val »).
     Nom et SIREN concordent : seul le volume les distingue d'une vraie publication. */
  const sParis = sirenDe("75056"), sRosny = sirenDe("93064");
  const lignes = ["COLL_NOM;COLL_SIRET;DELIB_ID;DELIB_DATE;DELIB_OBJET"];
  for (let i = 0; i < 7; i++) lignes.push(`VILLE DE PARIS;${sParis}00019;T${i};2026-03-0${i + 1};TEST ME`);
  for (let i = 0; i < 25; i++) lignes.push(`Rosny-sous-Bois;${sRosny}00011;R${i};2025-01-${String(i + 1).padStart(2, "0")};Délibération ${i}`);
  const reponses = {
    "https://www.data.gouv.fr/api/1/datasets/?schema=scdl%2Fdeliberations&page_size=100&page=1": { data: [{ slug: "agregateur", spatial: null }] },
    "https://www.data.gouv.fr/api/1/datasets/agregateur/": { resources: [{ format: "csv", url: "https://static/agregateur.csv" }], license: "fr-lo", page: "https://www.data.gouv.fr/datasets/agregateur/" },
    "https://static/agregateur.csv": lignes.join("\n") + "\n",
  };
  const lire = async url => { if (!(url in reponses)) throw new Error("404 " + url); return reponses[url]; };
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "delib-seuil-"));
  const bilan = await collecter({ registre: { sources: [] }, communes: COMMUNES, lire, sortie, jour: "2026-12-15", decouvrirDatagouv: true });
  assert.deepEqual(bilan.communes, ["93064"], "Rosny (25 décisions) gardée, Paris (7 lignes) écartée");
  assert.equal(JSON.parse(fs.readFileSync(path.join(sortie, "75.json"), "utf8")).decisions.length, 0);
  const s = bilan.parSource.find(x => x.source === "agregateur");
  assert.equal(s.rejets.trop_peu, 7, "les 7 lignes écartées sont comptées, avec leur raison");
});
