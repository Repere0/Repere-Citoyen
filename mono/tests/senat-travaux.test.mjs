/* Les travaux du Sénat (16/12/2026) : lecture des CSV de data.senat.fr (lignes extraites de la sonde du runner),
   rattachement sûr ou absent, fenêtre du mandat en cours, agenda par catégorie. */
import test from "node:test";
import assert from "node:assert/strict";
import { lireCsv, dateIso, senateursEnFonction, indexNoms, auteurs, questions, agenda, appartenances, textes, rapports } from "../scripts/collecte-senat-travaux.mjs";

const GENERAL = `% Requête :select ...
% suite de la requête
Matricule,Qualité,Nom usuel,Prénom usuel,État,Date naissance,Date de décès,Groupe politique,Type d'app au grp politique,Commission permanente,Circonscription,Fonction au Bureau du Sénat,Courrier électronique,PCS INSEE,Catégorie professionnelle,Description de la profession
11111A,M.,Henno,Olivier,ACTIF,1960-01-01 00:00:00.0,,UC,,commission des affaires sociales,Nord,,o.henno@senat.fr,x,y,z
22222B,Mme,Martin,Claire,ACTIF,1970-01-01 00:00:00.0,,LR,,commission des lois,Paris,,non public,x,y,z
33333C,M.,Martin,Claire,ACTIF,1971-01-01 00:00:00.0,,SOC,,commission des finances,Gard,,non public,x,y,z
44444D,M.,Abadie,François,ANCIEN,1930-06-19 00:00:00.0,2001-03-02 00:00:00.0,RDSE,,commission de la culture,Hautes-Pyrénées,,Non public,x,y,z`;
const ELUSEN = `Matricule,Qualité,Nom usuel,Prénom usuel,État Sénateur,Identifiant mandat,Date d'élection,Date de début de mandat,Année de début de mandat,Motif début de mandat,Date de fin de mandat,Année de fin de mandat,Motif fin de mandat,Commentaire
11111A,M.,Henno,Olivier,ACTIF,2,2023-09-24 00:00:00.0,2023-10-02 00:00:00.0,,Renouvellement 1,,,,
11111A,M.,Henno,Olivier,ACTIF,1,2017-09-24 00:00:00.0,2017-10-02 00:00:00.0,,Election,2023-10-01 00:00:00.0,,Fin de mandat,
22222B,Mme,Martin,Claire,ACTIF,1,2026-09-27 00:00:00.0,2026-10-01 00:00:00.0,,Election,,,,
33333C,M.,Martin,Claire,ACTIF,1,2026-09-27 00:00:00.0,2026-10-01 00:00:00.0,,Election,,,,`;

test("CSV : lignes « % » sautées, guillemets doublés, séparateur détecté", () => {
  const g = lireCsv(GENERAL, ",");
  assert.equal(g.length, 4);
  assert.equal(g[0]["Nom usuel"], "Henno");
  const r = lireCsv('Titre;Auteurs\n"la loi ""X""; suite";"A, B"\n', ";");
  assert.deepEqual(r, [{ Titre: 'la loi "X"; suite', Auteurs: "A, B" }]);
});

test("dates : trois formes publiées, rien d'inventé", () => {
  assert.equal(dateIso("16/12/2026"), "2026-12-16");
  assert.equal(dateIso("2026-10-01 00:00:00.0"), "2026-10-01");
  assert.equal(dateIso(""), null);
});

const sen = senateursEnFonction(lireCsv(GENERAL, ","), lireCsv(ELUSEN, ","));
test("en fonction : ACTIF avec un mandat sans date de fin ; début du mandat EN COURS ; jamais l'adresse ni la naissance", () => {
  assert.deepEqual(Object.keys(sen).sort(), ["11111A", "22222B", "33333C"]);
  assert.equal(sen["11111A"].debut_mandat, "2023-10-02", "le mandat terminé de 2017 n'est pas le mandat en cours");
  assert.ok(!JSON.stringify(sen).includes("@senat.fr") && !JSON.stringify(sen).includes("1960"), "ni adresse électronique ni date de naissance");
});

test("rattachement par nom : un seul sénateur, sinon aucun (décision 2)", () => {
  const ix = indexNoms(sen);
  assert.deepEqual(auteurs("Olivier HENNO, Corinne IMBERT", ix), [{ nom: "Olivier HENNO", matricule: "11111A" }, { nom: "Corinne IMBERT" }]);
  assert.deepEqual(auteurs("Claire MARTIN", ix), [{ nom: "Claire MARTIN" }], "deux sénateurs « Claire Martin » : aucun lien");
});

test("questions : nom, prénom ET circonscription ; sinon publiée sans rattachement", () => {
  const Q = lireCsv(`Sort;Nature;Numéro;Référence;Titre;Nom;Prénom;Civilité;Circonscription;Groupe;Type Appartenance;Date de publication JO;Ministère de dépôt;Date de transmission;Ministère de transmission;Ministère de réponse;Date de réponse JO;Référence de la question rappelée;Thème(s);Thème QC;URL Question
Réponse reçue;QE;1;R1;Collecte de la taxe;Martin;Claire;Mme;Paris;LR;;2026-11-18;Économie;;;;2026-12-01;;Collectivités territoriales,Économie;;http://www.senat.fr/q1.html
En attente;QE;2;R2;Autre;Martin;Claire;Mme;Lot;LR;;2026-11-19;Économie;;;;;;;;http://www.senat.fr/q2.html
En attente;QE;3;R3;Ancienne;Henno;Olivier;M.;Nord;UC;;2019-01-01;Économie;;;;;;;;http://www.senat.fr/q3.html`, ";");
  const q = questions(Q, sen, "2023-10-02");
  assert.equal(q.length, 2, "la question de 2019 est hors du mandat en cours");
  assert.equal(q[0].auteurs[0].matricule, "22222B");
  assert.equal(q[1].auteurs[0].matricule, undefined, "circonscription différente : pas de rattachement");
  assert.equal(q[0].url, "https://www.senat.fr/q1.html");
  assert.deepEqual(q[0].themes, ["Collectivités territoriales", "Économie"]);
});

test("rapports : une commission d'enquête a sa catégorie ; le résumé publié est gardé", () => {
  const R = lireCsv(`Session;Numéro;Tome;Type de rapport;Auteurs;Organismes;Titre court;Titre long;Résumé;Date de dépôt;URL;Thèmes
2026;282;0;Rapport législatif;Olivier HENNO;commission des affaires sociales;Financement de la sécurité sociale pour 2027;;Résumé publié;16/12/2026;http://www.senat.fr/rap/l26-282/l26-282.html;Sécurité sociale
2025;700;0;Rapport de commission d'enquête;Claire MARTIN;Commission d'enquête X;Enquête X;;;01/07/2026;http://www.senat.fr/rap/r25-700/r25-700.html;`, ";");
  const r = rapports(R, indexNoms(sen), "2023-10-02");
  assert.deepEqual(r.map(x => x.cat), ["rapports", "enquetes"]);
  assert.equal(r[0].resume, "Résumé publié");
  assert.equal(r[0].auteurs[0].matricule, "11111A");
});

test("agenda : séance publique, audition, travaux en commission ; titre, date, lien seulement (décision 1)", () => {
  const ics = "BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART:20261216T090000\r\nSUMMARY:Audition de M. Martin Ajdari\\, président de l’Arcom\r\nCATEGORIES:Commission\r\nDESCRIPTION:texte long\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nDTSTART:20261216T143000\r\nSUMMARY:Projet de loi de finances\r\nCATEGORIES:Séance publique\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nDTSTART:20261217\r\nSUMMARY:Examen du rapport\r\nCATEGORIES:Commission\r\nEND:VEVENT\r\nEND:VCALENDAR";
  const a = agenda(ics);
  assert.deepEqual(a.map(x => x.cat), ["auditions", "seances", "commissions"]);
  assert.equal(a[0].titre, "Audition de M. Martin Ajdari, président de l’Arcom");
  assert.equal(a[0].heure, "09:00");
  assert.ok(!("description" in a[0]) && !JSON.stringify(a).includes("texte long"), "aucune description recopiée");
});

test("appartenances en cours seulement, pour les sénateurs en fonction", () => {
  const C = lireCsv(`Matricule,Qualité,Nom usuel,Prénom usuel,État Sénateur,Nom commission,Type commission,Id d'appartenance,Début d'appartenance,Fin d'appartenance,Id de fonction,Début de fonction,Fin de fonction,Fonction
11111A,M.,Henno,Olivier,ACTIF,commission des affaires sociales,Commission permanente,1,2023-10-05 00:00:00.0,,1,,,Membre
11111A,M.,Henno,Olivier,ACTIF,commission des lois,Commission permanente,2,2020-10-05 00:00:00.0,2023-10-01 00:00:00.0,1,,,Membre
44444D,M.,Abadie,François,ANCIEN,commission de la culture,Commission permanente,3,1990-10-05 00:00:00.0,,1,,,Membre`, ",");
  const a = appartenances(C, [], sen);
  assert.deepEqual(Object.keys(a), ["11111A"]);
  assert.deepEqual(a["11111A"].map(x => x.organisme), ["commission des affaires sociales"]);
});

test("textes : fenêtre du mandat, URL en https", () => {
  const P = lireCsv(`Session;Numéro de texte;Date de dépôt;Auteurs;Titre;Type de dossier;URL du dossier;État du dossier;Décision du CC;Date de la décision;Date de promulgation;Numéro de la loi;Thèmes
2026;261;"15/12/2026";"Olivier HENNO";"proposition de loi visant à X";"proposition de loi";"http://www.senat.fr/dossier-legislatif/ppl26-261.html";"en cours";"";"";"";"";"Société"
1974;484;"30/06/1975";"Jacques HABERT";"proposition de loi ancienne";"proposition de loi";"http://www.senat.fr/dossier-legislatif/ppl74-484.html";"caduc";"";"";"";"";""`, ";");
  const t = textes(P, indexNoms(sen), "2023-10-02");
  assert.equal(t.length, 1);
  assert.equal(t[0].url, "https://www.senat.fr/dossier-legislatif/ppl26-261.html");
  assert.equal(t[0].auteurs[0].matricule, "11111A");
});

test("découpage : une catégorie par fichier, questions par année, un fichier par sénateur ; index sans compteur par sénateur", async () => {
  const { decouper } = await import("../scripts/collecte-senat-travaux.mjs");
  const f = { genere_le: "2026-12-16", depuis: "2023-10-02", sources: { ppl: { producteur: "Sénat", licence: "Licence Ouverte 2.0", modifie: "x" } },
    senateurs: { "11111A": { nom: "Henno", prenom: "Olivier" }, "22222B": { nom: "Martin", prenom: "Claire" } },
    entrees: [
      { cat: "questions", date: "2026-11-18", titre: "q1", auteurs: [{ nom: "Claire Martin", matricule: "22222B" }] },
      { cat: "questions", date: "2025-01-10", titre: "q0", auteurs: [{ nom: "X" }] },
      { cat: "textes", date: "2026-12-15", titre: "t", auteurs: [{ nom: "Olivier HENNO", matricule: "11111A" }, { nom: "Claire MARTIN" }] },
      { cat: "auditions", date: "2026-12-17", titre: "Audition de M. X" },
    ] };
  const d = decouper(f);
  assert.deepEqual(Object.keys(d).filter(n => n.startsWith("senat/travaux/questions-")).sort(), ["senat/travaux/questions-2025-01.json", "senat/travaux/questions-2026-11.json"]);
  assert.equal(d["senat/senateurs/11111A.json"].entrees.length, 1);
  assert.equal(d["senat/senateurs/11111A.json"].entrees[0].role, "premier signataire");
  assert.deepEqual(d["senat/travaux/textes-2026.json"].entrees[0].auteurs, ["11111A", { nom: "Claire MARTIN" }], "rattaché : matricule ; non rattaché : le nom tel que publié");
  assert.equal(d["senat/travaux/index.json"].noms["11111A"], "Olivier Henno", "le nom se lit dans l'index");
  assert.equal(d["senat/senateurs/22222B.json"].entrees.length, 1, "l'auteur sans lien (nom non unique) n'est rattaché à personne");
  const ix = d["senat/travaux/index.json"];
  assert.equal(ix.categories.length, 8);
  assert.equal(ix.categories.find(c => c.cat === "auditions").fenetre, "agenda", "l'agenda dit qu'il est une fenêtre");
  assert.ok(!JSON.stringify(ix).match(/"senateurs":\{/) && Array.isArray(ix.senateurs), "l'index liste les matricules, sans aucun compte par sénateur");
  assert.equal(ix.sources.ppl.licence, "Licence Ouverte 2.0");
});
