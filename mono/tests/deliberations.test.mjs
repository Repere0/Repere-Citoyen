/* DÉLIBÉRATIONS D'ÎLE-DE-FRANCE (porteur, 09/12/2026). Écrit AVANT le collecteur.
 * Portails ouverts seulement (data.gouv.fr, Opendatasoft) au schéma SCDL « délibérations » ; aucune page de mairie lue
 * (D28, ADR 0005) ; de chaque délibération : objet, date, lien, jamais le texte entier (décision du porteur, RGPD).
 * Échantillons au format réel des deux sources ; aucun réseau (fetch simulé). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { lireCsv, versDecision, rattacher, communesIdf, normaliserLigne, colonnesScdl } from "../scripts/deliberations/scdl.mjs";
import { collecter } from "../scripts/collecte-deliberations.mjs";

/* Sans licence déclarée, rien n'est publié (porteur, 26/12/2026) : les jeux de ces essais en ont une ; le refus a son propre test. */
const LIBRE = { default: { license: "Licence Ouverte" } };
const FIX = "tests/fixtures/deliberations";
const COMMUNES = communesIdf(JSON.parse(fs.readFileSync("scripts/decoupage-idf.json", "utf8")));

test("lireCsv : séparateur « ; » ou « , », guillemets, en-têtes SCDL en minuscules", () => {
  const l = lireCsv(fs.readFileSync(path.join(FIX, "pontault.csv"), "utf8"));
  assert.equal(l.length, 4);
  assert.equal(l[0].delib_objet, "Budget primitif 2024 ; vote du budget principal");
  assert.equal(l[0].coll_siret, "21770373500017");
  assert.deepEqual(lireCsv("A,B\n1,\"x, y\"\n"), [{ a: "1", b: "x, y" }]);
});

test("versDecision : le modèle « Décision publique », objet tronqué à 200 caractères, aucun texte entier", () => {
  const [l] = lireCsv(fs.readFileSync(path.join(FIX, "pontault.csv"), "utf8"));
  const d = versDecision(l, { insee: "77373", source: "https://www.data.gouv.fr/x" });
  assert.match(d.id, /^[0-9a-f]{16}$/);
  assert.deepEqual({ ...d, id: "" }, { id: "", institution: "Pontault-Combault", siret: "21770373500017", insee: "77373", date: "2023-12-14",
    numero: "2023-12-01", sujet: "Budget primitif 2024 ; vote du budget principal", matiere: "Décisions budgétaires", montant: null, statut: "voté",
    vote: { pour: 30, contre: 7, abstention: 0 }, lien_source: "https://www.pontault-combault.fr/delib/2023-12-01.pdf", jeu: "https://www.data.gouv.fr/x" });
  assert.equal(versDecision({ ...l, delib_objet: "x".repeat(300) }, {}).sujet.length, 200);
  assert.equal(versDecision({ ...l, delib_id: "" }, {}), null, "sans numéro : pas de clé unique, ligne ignorée");
  assert.equal(versDecision({ ...l, delib_date: "14/12/2023" }, {}).date, "2023-12-14", "date française acceptée");
  assert.equal(versDecision({ ...l, delib_date: "bientôt" }, {}), null, "date illisible : ligne ignorée");
  assert.ok(!("texte_extrait" in d));
});

test("versDecision : date compacte JJMMAAAA (Cachan, essai réel du 11/12/2026), jamais devinée", () => {
  const [l] = lireCsv(fs.readFileSync(path.join(FIX, "pontault.csv"), "utf8"));
  const date = (v, insee = "94016") => versDecision({ ...l, delib_date: v }, { insee })?.date ?? null;
  for (const v of ["21032026", "12_12_24", "20_05_2020"]) for (const autre of ["77373", null]) assert.equal(date(v, autre), null, `${v} : lu à Cachan seulement`);
  assert.equal(date("21032099"), null, "2099 : jamais une date de délibération");
  /* Cachan publie delib_date en nombre : 21032026. Le 11/12/2026, 811 délibérations sur 1 062 étaient rejetées. */
  assert.equal(date(21032026), "2026-03-21", "JJMMAAAA en nombre");
  assert.equal(date("21032026"), "2026-03-21", "JJMMAAAA en texte");
  assert.equal(date(1032026), "2026-03-01", "nombre sans le zéro de tête du jour");
  assert.equal(date("20231214"), "2023-12-14", "AAAAMMJJ");
  assert.equal(date("31022026"), null, "31 février : n'existe pas, ligne ignorée");
  assert.equal(date("12345678"), null, "ni JJMMAAAA ni AAAAMMJJ valide : ligne ignorée");
  assert.equal(date("1032"), null, "trop court : ligne ignorée");
  assert.equal(date("2023-12-14"), "2023-12-14", "la forme ISO reste lue comme avant");
  /* Essai réseau réel du 11/12/2026 (run 48778583956) : il reste 464 rejets à Cachan, au format « 12_12_24 ». */
  assert.equal(date("12_12_24"), "2024-12-12", "JJ_MM_AA : année à deux chiffres, siècle 2000");
  assert.equal(date("3_7_25"), "2025-07-03", "jour et mois sans zéro");
  assert.equal(date("31_02_24"), null, "date qui n'existe pas : ignorée");
  assert.equal(date("12_12_99"), null, "2099 est dans le futur : jamais une date de délibération, ignorée");
  /* 2e essai réel (run 48783577329) : 431 rejets restants, dont « 20_05_2020 » et « 01-01-28 ». */
  assert.equal(date("20_05_2020"), "2020-05-20", "JJ_MM_AAAA");
  assert.equal(date("3.7.2025"), "2025-07-03", "JJ.MM.AAAA");
  assert.equal(date("01-01-28"), null, "2028 : année future, jamais devinée");
});

test("rattacher : par le nom de la commune (sans accent), ou par le SIREN de l'intercommunalité", () => {
  assert.deepEqual(rattacher({ coll_nom: "Evry-Courcouronnes", coll_siret: "20008352500010" }, COMMUNES), { insee: "91228", dep: "91", nom: "Évry-Courcouronnes" });
  const epci = rattacher({ coll_nom: "Communauté d'agglomération GPS", coll_siret: "20005922800014" }, COMMUNES);
  assert.equal(epci.dep, "91"); assert.equal(epci.insee, null); assert.equal(epci.epci, "200059228");
  assert.equal(rattacher({ coll_nom: "Boé", coll_siret: "21470032800017" }, COMMUNES), null, "hors Île-de-France : rien");
});

test("collecter : deux sources, idempotent (SIRET + numéro), un fichier par département, journal et compteurs", async () => {
  const reponses = {
    "https://www.data.gouv.fr/api/1/datasets/pontault/": { resources: [{ format: "csv", url: "https://static/pontault.csv", schema: { name: "scdl/deliberations" } }], license: "lov2", page: "https://www.data.gouv.fr/x" },
    "https://static/pontault.csv": fs.readFileSync(path.join(FIX, "pontault.csv"), "utf8"),
    "https://evry.example/api/explore/v2.1/catalog/datasets?limit=100&offset=0": { results: [{ dataset_id: "deliberations0", metas: LIBRE, fields: [{ name: "delib_objet" }, { name: "delib_date" }, { name: "delib_id" }] }, { dataset_id: "budget", fields: [{ name: "montant" }] }] },
    "https://evry.example/api/explore/v2.1/catalog/datasets/deliberations0/exports/json": JSON.parse(fs.readFileSync(path.join(FIX, "evry-ods.json"), "utf8")),
    "https://gps.example/api/explore/v2.1/catalog/datasets?limit=100&offset=0": { total_count: 101, results: [{ dataset_id: "deliberation-gps", metas: LIBRE, fields: [{ name: "delib_objet" }, { name: "delib_date" }, { name: "delib_id" }] }] },
    /* Catalogue sur deux pages : le jeu SCDL est trouvé à la seconde, quel que soit son titre. */
    "https://gps.example/api/explore/v2.1/catalog/datasets?limit=100&offset=100": { total_count: 101, results: [{ dataset_id: "actes-2024", metas: LIBRE, fields: [{ name: "delib_objet" }, { name: "delib_date" }, { name: "delib_id" }] }] },
    "https://gps.example/api/explore/v2.1/catalog/datasets/actes-2024/exports/json": [{ coll_nom: "Lisses", coll_siret: "21910340000010", delib_id: "L1", delib_date: "2024-03-01", delib_objet: "Budget" }],
    "https://gps.example/api/explore/v2.1/catalog/datasets/deliberation-gps/exports/json": JSON.parse(fs.readFileSync(path.join(FIX, "gps-ods.json"), "utf8")),
  };
  const lire = async url => { if (!(url in reponses)) throw new Error("404 " + url); return reponses[url]; };
  const registre = { sources: [
    { type: "datagouv", jeu: "pontault" },
    { type: "opendatasoft", domaine: "evry.example" },
    { type: "opendatasoft", domaine: "gps.example" },
    { type: "opendatasoft", domaine: "absent.example" },
  ] };
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "delib-"));
  const bilan = await collecter({ registre, communes: COMMUNES, lire, sortie, jour: "2026-12-09", decouvrirDatagouv: false });
  assert.deepEqual(bilan.communes.sort(), ["77373", "91228", "91340"]);
  const d77 = JSON.parse(fs.readFileSync(path.join(sortie, "77.json"), "utf8"));
  assert.equal(d77.decisions.filter(x => x.insee === "77373").length, 2, "doublon (même SIRET et numéro) écarté, ligne sans numéro ignorée");
  assert.equal(d77.decisions.filter(x => x.epci === "200059228").length, 1, "l'acte de Grand Paris Sud aussi en Seine-et-Marne (l'agglomération y a des communes)");
  assert.ok(d77.source && d77.maj === "2026-12-09");
  const d91 = JSON.parse(fs.readFileSync(path.join(sortie, "91.json"), "utf8"));
  assert.equal(d91.decisions.length, 4, "deux d'Évry, une de l'agglomération, une de Lisses trouvée en page 2");
  assert.equal(d91.decisions.find(x => x.numero === "CC2024-120").epci, "200059228");
  const meta = JSON.parse(fs.readFileSync(path.join(sortie, "meta.json"), "utf8"));
  assert.equal(meta.par_source.length, 4);
  assert.equal(meta.par_source.find(s => s.source === "absent.example").erreur.startsWith("404"), true, "une source en panne ne bloque pas les autres");
  const journal = JSON.parse(fs.readFileSync(path.join(sortie, "journal.json"), "utf8"));
  assert.ok(journal.erreurs.length >= 1);
  /* Idempotence : relancé, le même résultat */
  await collecter({ registre, communes: COMMUNES, lire, sortie, jour: "2026-12-09", decouvrirDatagouv: false });
  assert.equal(JSON.parse(fs.readFileSync(path.join(sortie, "77.json"), "utf8")).decisions.length, 3);
});

test("rattacher : « Ville de », « Commune de », « Mairie de » et la casse ne gênent pas ; une source d'une seule commune la donne", () => {
  for (const nom of ["Ville de Lisses", "COMMUNE DE LISSES", "Mairie de Lisses", "lisses"])
    assert.equal(rattacher({ coll_nom: nom, coll_siret: "" }, COMMUNES)?.insee, "91340", nom);
  assert.equal(rattacher({ coll_nom: "Conseil municipal", coll_siret: "" }, COMMUNES, "92040")?.insee, "92040", "repli : la commune de la source");
  assert.equal(rattacher({ coll_nom: "Conseil municipal", coll_siret: "" }, COMMUNES, "99999"), null, "repli hors Île-de-France : rien");
});

test("collecter : chaque rejet est compté avec sa raison et un exemple (diagnostic sans deviner)", async () => {
  const lire = async url => {
    if (url.includes("/catalog/datasets?")) return { total_count: 1, results: [{ dataset_id: "d", metas: LIBRE, fields: [{ name: "delib_objet" }, { name: "delib_date" }, { name: "delib_id" }] }] };
    return [{ coll_nom: "Inconnue-sur-Seine", delib_id: "1", delib_date: "2024-01-01", delib_objet: "x" }, { coll_nom: "Lisses", delib_id: "", delib_date: "2024-01-01", delib_objet: "x" }];
  };
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "delib-diag-"));
  await collecter({ registre: { sources: [{ type: "opendatasoft", domaine: "x.example" }] }, communes: COMMUNES, lire, sortie, jour: "2026-12-09", decouvrirDatagouv: false });
  const s = JSON.parse(fs.readFileSync(path.join(sortie, "meta.json"), "utf8")).par_source[0];
  assert.equal(s.rejets.non_rattachee, 1); assert.equal(s.rejets.incomplete, 1);
  assert.deepEqual(s.exemples.non_rattachee, ["Inconnue-sur-Seine"]);
  assert.deepEqual(s.exemples.colonnes, ["coll_nom", "delib_date", "delib_id", "delib_objet"]);
});

test("variantes de colonnes réelles (essai du 09/12/2026) : Cesson, Cachan, Bondoufle ramenées au SCDL ; Paris « emploi » écarté", () => {
  const cesson = ["coll_nom", "coll_siret", "budget_annee", "delib_num", "delib_date", "delib_objet", "vote_eff", "vote_votant", "vote_pour", "vote_contre", "vote_abst", "delib_url"];
  const cachan = ["mandature", "matiere", "delib_num", "delib_date", "delib_objet", "pref_date", "fichier"];
  const bondoufle = ["collectivite", "ndeg_siret", "code_interne", "code_instance", "date_seance", "annee", "ndeg_passage", "reference", "titre", "nom_du_budget"];
  const parisEmploi = ["ville", "budget", "type_de_budget", "numero_de_deliberation", "date_de_deliberation", "direction_code"];
  for (const c of [cesson, cachan, bondoufle]) assert.equal(colonnesScdl(c), true, c.join(","));
  assert.equal(colonnesScdl(parisEmploi), false, "sans objet : pas une liste de délibérations");
  const l = normaliserLigne({ delib_num: "2023-12", delib_date: "2023-12-14", delib_objet: "Budget", vote_abst: "2", fichier: "https://cachan.example/a.pdf" });
  assert.deepEqual([l.delib_id, l.vote_abstention, l.delib_url], ["2023-12", "2", "https://cachan.example/a.pdf"]);
  const b = normaliserLigne({ collectivite: "Bondoufle", ndeg_siret: "21910086000013", date_seance: "2024-05-21", reference: "2024-41", titre: "Subvention" });
  assert.deepEqual([b.coll_nom, b.coll_siret, b.delib_date, b.delib_id, b.delib_objet], ["Bondoufle", "21910086000013", "2024-05-21", "2024-41", "Subvention"]);
  assert.equal(normaliserLigne({ delib_id: "A", delib_num: "B" }).delib_id, "A", "la colonne SCDL officielle passe avant la variante");
});

test("registre réel : aucune source de type « page de mairie », chaque entrée a un type connu", () => {
  const r = JSON.parse(fs.readFileSync("scripts/deliberations/sources-idf.json", "utf8"));
  assert.ok(r.sources.length >= 5);
  for (const s of r.sources) assert.ok(["datagouv", "opendatasoft", "hub"].includes(s.type), JSON.stringify(s));
  /* 26/12/2026 : aucune des 18 communes ne dépend de la recherche automatique, qui change d'un matin à l'autre. */
  const texte = JSON.stringify(r.sources);
  for (const j of ["deliberations-23", "deliberations-de-la-ville-du-pre-saint-gervais-sur-la-periode-2003-2021", "deliberations-rambouillet-2019", "deliberations-du-conseil-municipal-5", "liste-des-deliberations-rosny-sous-bois", "deliberations-2021@moissycramayel-grandparissud", "deliberations-grigny@grigny91-grandparissud"]) assert.ok(texte.includes(`"${j}"`), j);
  assert.equal(new Set(r.sources.map(s => s.jeu || s.id || s.domaine)).size, r.sources.length, "une source inscrite deux fois");
});

/* ---------- L'ÉCRAN (porteur, 09/12/2026, 15 h 36) : la règle du cœur, testée sans écran ---------- */
test("deliberationsCommune : la commune seule, les plus récentes d'abord, recherche sans accents, thème par mots-clés", async () => {
  const { deliberationsCommune, THEMES_DELIBERATION, themesDeliberation } = await import("../packages/core/src/index.js");
  const paquet = { decisions: [
    { id: "1", insee: "77373", date: "2023-12-14", sujet: "Budget primitif 2024 ; vote du budget principal", matiere: "Décisions budgétaires" },
    { id: "2", insee: "77373", date: "2024-03-02", sujet: "Révision du plan local d'urbanisme", matiere: null },
    { id: "3", insee: "77373", date: "2024-05-10", sujet: "Tableau des emplois : création de deux postes", matiere: "Fonction publique" },
    { id: "4", insee: "77373", date: "2024-06-01", sujet: "Tarifs de la restauration scolaire", matiere: null },
    { id: "5", insee: "77067", date: "2024-07-01", sujet: "Budget de Cesson", matiere: null },
    { id: "6", insee: null, epci: "200057958", date: "2024-08-01", sujet: "Délibération de l'agglomération", matiere: null },
  ] };
  assert.deepEqual(deliberationsCommune(paquet, "77373").map(d => d.id), ["4", "3", "2", "1"], "la commune seule, la plus récente d'abord");
  assert.deepEqual(deliberationsCommune(paquet, "77373", { saisie: "urbanisme" }).map(d => d.id), ["2"]);
  assert.deepEqual(deliberationsCommune(paquet, "77373", { saisie: "revision plan" }).map(d => d.id), ["2"], "sans accents, plusieurs mots");
  assert.deepEqual(deliberationsCommune(paquet, "77373", { theme: "budget" }).map(d => d.id), ["4", "1"], "« tarifs » et « budget » sont du budget");
  assert.deepEqual(deliberationsCommune(paquet, "77373", { theme: "ecoles" }).map(d => d.id), ["4"]);
  assert.deepEqual(deliberationsCommune(paquet, "77373", { theme: "personnel" }).map(d => d.id), ["3"]);
  assert.deepEqual(deliberationsCommune(paquet, "77373", { theme: "urbanisme" }).map(d => d.id), ["2"]);
  assert.deepEqual(deliberationsCommune(paquet, "99999"), []);
  assert.deepEqual(deliberationsCommune(null, "77373"), []);
  assert.deepEqual(themesDeliberation(paquet.decisions[3]).sort(), ["budget", "ecoles"]);
  assert.deepEqual(THEMES_DELIBERATION.map(t => t.cle), ["budget", "urbanisme", "personnel", "ecoles"]);
  for (const t of THEMES_DELIBERATION) assert.match(t.libelle, /^[A-ZÉ]/);
});

test("adresse : un fichier par département, jamais par commune ; code invalide refusé", async () => {
  const c = await import("../packages/data-utils/src/client.js");
  assert.match(c.adresseDeliberations("77"), /\/deliberations\/77\.json$/);
  for (const faux of ["77373", "", "../x", null]) assert.throws(() => c.adresseDeliberations(faux), /invalide/);
  assert.equal(typeof c.chargerDeliberations, "function");
});

test("magasin : le paquet d'un département est gardé (hors ligne, sans retéléchargement) ; une clé de commune ne l'est jamais", async () => {
  const { estDonneePublique } = await import("../packages/data-utils/src/store.js");
  const paquet = { v: 1, maj: "2026-12-09", source: { producteur: "x" }, decisions: [] };
  assert.equal(estDonneePublique("delib:77", paquet), true, "« delib » rangé par département, comme « proj »");
  assert.equal(estDonneePublique("delib:77373", paquet), false, "jamais un code de commune");
});

/* ---------- INTERCOMMUNALITÉS (porteur, 09/12/2026, 17 h 47) ---------- */
test("EPCI : un jeu déclaré d'une intercommunalité lui est rattaché (jamais à la commune du portail), dans chacun de ses départements", async () => {
  const lignesGps = [{ oxyad: "x", instance: "Conseil communautaire", jour: "2024-10-08", annee: "2024", numero_de_registre: "CC2024-120", intitule_de_la_deliberation: "Plan local de mobilités", fichier_pdf: "https://data.grandparissud.fr/delib/CC2024-120.pdf" }];
  const lire = async url => {
    if (url.includes("/catalog/datasets?")) return { total_count: 1, results: [{ dataset_id: "deliberation-de-grand-paris-sud", metas: LIBRE, fields: ["oxyad", "instance", "jour", "annee", "numero_de_registre", "intitule_de_la_deliberation", "dga", "fichier_pdf"].map(name => ({ name })) }] };
    return lignesGps;
  };
  const registre = { jeux_epci: { "deliberation-de-grand-paris-sud": "200059228" }, sources: [
    { type: "opendatasoft", domaine: "bondoufle.example", insee: "91086" }, { type: "opendatasoft", domaine: "cesson.example", insee: "77067" } ] };
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "delib-epci-"));
  const bilan = await collecter({ registre, communes: COMMUNES, lire, sortie, jour: "2026-12-09", decouvrirDatagouv: false });
  assert.deepEqual(bilan.communes, [], "aucune commune : ce sont des actes de l'intercommunalité");
  for (const dep of ["77", "91"]) {
    const p = JSON.parse(fs.readFileSync(path.join(sortie, `${dep}.json`), "utf8"));
    assert.equal(p.decisions.length, 1, `${dep} : une seule fois, malgré deux portails`);
    const d = p.decisions[0];
    assert.equal(d.insee, null); assert.equal(d.epci, "200059228");
    assert.equal(d.sujet, "Plan local de mobilités"); assert.equal(d.date, "2024-10-08"); assert.equal(d.numero, "CC2024-120");
    assert.equal(d.lien_source, "https://data.grandparissud.fr/delib/CC2024-120.pdf");
    assert.equal(p.epci["200059228"].nom, "CA Grand Paris Sud Seine Essonne Sénart");
    assert.ok(p.epci["200059228"].communes.includes("91086") && p.epci["200059228"].communes.includes("77067"));
  }
});

test("deliberationsIntercommunalite : les actes de l'EPCI de la commune, avec son nom", async () => {
  const { deliberationsIntercommunalite } = await import("../packages/core/src/index.js");
  const paquet = { decisions: [{ id: "a", insee: null, epci: "200059228", date: "2024-10-08", sujet: "Plan local de mobilités" }, { id: "b", insee: "91086", date: "2024-11-01", sujet: "Budget" }],
    epci: { "200059228": { nom: "CA Grand Paris Sud Seine Essonne Sénart", communes: ["91086", "77067"] } } };
  const r = deliberationsIntercommunalite(paquet, "77067");
  assert.equal(r.nom, "CA Grand Paris Sud Seine Essonne Sénart");
  assert.deepEqual(r.decisions.map(d => d.id), ["a"]);
  assert.equal(deliberationsIntercommunalite(paquet, "75056"), null);
  assert.equal(deliberationsIntercommunalite(null, "77067"), null);
});

test("un jeu en erreur n'arrête pas son portail ; un jeu fédéré est lu sur son portail d'origine (essai du 09/12/2026)", async () => {
  const SCDL = [{ name: "delib_id" }, { name: "delib_date" }, { name: "delib_objet" }];
  const lire = async url => {
    if (url === "https://bondoufle.example/api/explore/v2.1/catalog/datasets?limit=100&offset=0") return { total_count: 4, results: [
      { dataset_id: "casse", fields: SCDL },
      { dataset_id: "federe-parent", fields: SCDL, metas: { default: { license: "Licence Ouverte", federated: true, parent_domain: "gps-parent", source_domain_address: null, source_dataset: null } } },
      { dataset_id: "deliberations-bondoufle", fields: SCDL, metas: LIBRE },
      { dataset_id: "deliberation-de-grand-paris-sud", fields: [{ name: "numero_de_registre" }, { name: "jour" }, { name: "intitule_de_la_deliberation" }],
        metas: { default: { license: "Licence Ouverte", source_domain_address: "data.gps.example", source_dataset: "deliberation-gps" } } } ] };
    if (url.endsWith("/casse/exports/json")) throw new Error("404 " + url);
    if (url === "https://gps-parent.opendatasoft.com/api/explore/v2.1/catalog/datasets/federe-parent/exports/json") return [{ coll_nom: "Bondoufle", delib_id: "B2", delib_date: "2024-06-01", delib_objet: "Voirie" }];
    if (url === "https://bondoufle.example/api/explore/v2.1/catalog/datasets/deliberations-bondoufle/exports/json") return [{ coll_nom: "Bondoufle", delib_id: "B1", delib_date: "2024-05-21", delib_objet: "Subvention" }];
    if (url === "https://data.gps.example/api/explore/v2.1/catalog/datasets/deliberation-gps/exports/json") return [{ numero_de_registre: "CC1", jour: "2024-10-08", intitule_de_la_deliberation: "Mobilités" }];
    throw new Error("404 " + url);
  };
  const registre = { jeux_epci: { "deliberation-de-grand-paris-sud": "200059228" }, sources: [{ type: "opendatasoft", domaine: "bondoufle.example", insee: "91086" }] };
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "delib-fed-"));
  const b = await collecter({ registre, communes: COMMUNES, lire, sortie, jour: "2026-12-09", decouvrirDatagouv: false });
  const s = b.parSource[0];
  assert.equal(s.erreur, undefined, "le portail n'échoue pas pour un jeu");
  assert.equal(s.decisions, 3, "Bondoufle, l'acte fédéré de l'agglomération, et le jeu fédéré lu chez son domaine parent");
  assert.deepEqual(s.jeux_en_erreur.map(x => x.jeu), ["casse"]);
  assert.deepEqual(b.communes, ["91086"]); assert.deepEqual(b.epci, ["200059228"]);
});

test("intercommunalité d'une source découverte : le SIREN seul ne suffit pas, le nom concorde aussi (24/12/2026)", () => {
  const siret = "20005922800014";
  for (const nom of ["CA Grand Paris Sud Seine Essonne Sénart", "Communauté d'agglomération Grand Paris Sud", "GRAND PARIS SUD"]) assert.equal(rattacher({ coll_nom: nom, coll_siret: siret }, COMMUNES, null, { sirenSeul: true })?.epci, "200059228", nom);
  for (const nom of ["Commune de Bouloc", "", "Grand"]) assert.equal(rattacher({ coll_nom: nom, coll_siret: siret }, COMMUNES, null, { sirenSeul: true }), null, nom || "(vide)");
});

test("jeu d'une intercommunalité inscrit au registre : lu sans la découverte, avec sa licence (Val d'Essonne, 24/12/2026)", async () => {
  const reel = JSON.parse(fs.readFileSync(new URL("../scripts/deliberations/sources-idf.json", import.meta.url), "utf8")).sources.find(s => s.epci);
  assert.equal(reel.epci, "249100546"); assert.ok(reel.licence, "une source sans licence n'entre pas au registre");
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), "delib-registre-")), jeu = "jeu-de-l-agglomeration";
  const lire = async u => {
    if (u.includes(`/datasets/${jeu}/`)) return { resources: [{ format: "csv", url: "https://x.example/a.csv" }], page: "https://www.data.gouv.fr/datasets/jeu/" };
    if (u.endsWith("a.csv")) return "COLL_NOM,COLL_SIRET,DELIB_ID,DELIB_DATE,DELIB_OBJET\nCC,,2021-01,2021-02-03,Budget\n,,,,\n";
    throw new Error("404 " + u);
  };
  const b = await collecter({ registre: { sources: [{ type: "datagouv", jeu, epci: "200059228", licence: "Creative Commons Attribution" }] }, communes: COMMUNES, lire, sortie, jour: "2026-12-24", decouvrirDatagouv: false });
  assert.deepEqual(b.epci, ["200059228"], JSON.stringify(b.parSource));
  assert.equal(JSON.parse(fs.readFileSync(path.join(sortie, "91.json"), "utf8")).epci["200059228"].licence, "Creative Commons Attribution");
});

/* 26/12/2026 : deux jeux que le collecteur trouvait déjà sans savoir les lire (sonde en réseau réel du jour). */
test("conseil de territoire (GPSO) et Longjumeau : en-têtes réels lus, rattachés au bon endroit", async () => {
  const { lireCsv, normaliserLigne, colonnesScdl, communesIdf, rattacher, versDecision } = await import("../scripts/deliberations/scdl.mjs");
  const { decoder } = await import("../scripts/collecte-deliberations.mjs");
  const communes = communesIdf({ communes: [
    { codeInsee: "92040", nom: "Issy-les-Moulineaux", departement: "92", epci: { code: "200054781", nom: "Métropole du Grand Paris" }, ept: { code: "200057974", nom: "Grand Paris Seine Ouest" } },
    { codeInsee: "92048", nom: "Meudon", departement: "92", epci: { code: "200054781", nom: "Métropole du Grand Paris" }, ept: { code: "200057974", nom: "Grand Paris Seine Ouest" } },
    { codeInsee: "91345", nom: "Longjumeau", departement: "91", epci: { code: "200056232", nom: "CA Paris Saclay" }, ept: null }] });
  assert.deepEqual(communes.epciCommunes.get("200057974"), ["92040", "92048"]);
  const g = lireCsv("COLL_NOM;COLL_SIRET;ANNEE;IDENTIFIANT;DATE DELIBERATION;MATIERE;OBJET;PREF_DATE;VOTE_REEL;DELIB_URL;CONSEIL\nGPSO;20005797400018;2026;C2026-01;2026-12-10;7.1;Budget primitif;;;;CT");
  assert.ok(colonnesScdl(Object.keys(g[0])));
  const lg = normaliserLigne(g[0]), lieu = rattacher(lg, communes, null, { epciDuJeu: "200057974" });
  assert.equal(lieu.insee, null); assert.equal(lieu.dep, "92");
  assert.equal(versDecision(lg, { epci: lieu.epci }).sujet, "Budget primitif");
  const octets = Buffer.from("Collectivité;SIRET;Année;Numéro de délibération;Date du Conseil Municipal;Objet délibération\nLongjumeau;;2018;12;01/02/2018;Création d'un poste", "latin1");
  const l = lireCsv(decoder(octets)); assert.ok(colonnesScdl(Object.keys(l[0])), Object.keys(l[0]).join());
  const ll = normaliserLigne(l[0]); assert.equal(rattacher(ll, communes, "91345").insee, "91345");
  assert.deepEqual([versDecision(ll, { insee: "91345" }).date, versDecision(ll, { insee: "91345" }).sujet], ["2018-02-01", "Création d'un poste"]);
});
