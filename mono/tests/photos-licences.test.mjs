// Photos d'élus (V36, B3) : filtre de licences et rapprochement par nom, hors réseau.
// Les règles sont celles de scripts/collecte-photos-elus.mjs (ADR 0004, docs/data/photos-elus.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LICENCE_OK, appeler, concorde, familleRNE, photosReprises, rapprocherCandidats, vignettePlusPetite, fichiersPhotosSenat } from "../scripts/collecte-photos-elus.mjs";

test("licences : libres acceptées (CC BY, CC BY-SA, CC0, domaine public)", () => {
  for (const l of ["CC BY 4.0", "CC BY-SA 4.0", "CC BY-SA 3.0", "CC0 1.0", "CC0", "Public domain", "domaine public"])
    assert.ok(LICENCE_OK.test(l), l);
});

test("licences : FAL (Licence Art Libre) acceptée, comme CC BY-SA ; « European Parliament » toujours refusée", () => {
  for (const l of ["FAL", "FAL 1.3"]) assert.ok(LICENCE_OK.test(l), l);
  for (const l of ["European Parliament", "FAL-NC", "Attribution"]) assert.ok(!LICENCE_OK.test(l), l);
});

test("licences : non libres ou ambiguës refusées (NC, ND, GFDL, vide)", () => {
  for (const l of ["CC BY-NC-SA 4.0", "CC BY-ND 4.0", "CC BY-NC 2.0", "GFDL", "", "Copyrighted", "All rights reserved"])
    assert.ok(!LICENCE_OK.test(l), "« " + l + " » ne doit pas passer");
});

test("nom : le nom de famille doit apparaître mot pour mot", () => {
  assert.ok(concorde("Xavier Breton", "Breton"));
  assert.ok(!concorde("Xavier Bretonneau", "Breton"));
  assert.ok(!concorde("Xavier Breton", ""));
});

test("maires : le nom de famille du RNE est la partie en capitales", () => {
  assert.equal(familleRNE("Kadir MEBAREK"), "MEBAREK");
  assert.equal(familleRNE("Jean-Paul DUPONT"), "DUPONT");
});

/* Candidats (ADR 0008) : un seul item au nom exact, ou aucune photo. Lignes = réponses SPARQL déjà filtrées. */
test("candidats : rapprochés seulement si un seul item porte exactement leur nom", () => {
  const liste = [{ id: "a", prenom: "Marine", nom: "Le Pen" }, { id: "b", prenom: "Benoît", nom: "Mathieu" }, { id: "c", prenom: "Teddy", nom: "Riner" }, { id: "d", prenom: "Anne", nom: "Sans Photo" }];
  const r = rapprocherCandidats(liste, [
    { p: "http://www.wikidata.org/entity/Q12927", label: "Marine Le Pen", img: "x.jpg" }, { p: "http://www.wikidata.org/entity/Q12927", label: "Marine Le Pen", img: "y.jpg" },
    { p: "Q1", label: "Benoît Mathieu", img: "a.jpg" }, { p: "Q2", label: "Benoît Mathieu", img: "b.jpg" },
    { p: "Q3", label: "Anne Sans Photo", img: null },
  ]);
  assert.deepEqual(r.map(x => [x.id, x.wikidata, x.image, x.cle]), [["a", "Q12927", "x.jpg", "C:a"]]);
});

/* 17/11/2026 (12 photos sur 25) : la requête large (sans « personnalité politique ») ne sert qu'aux noms
   que la stricte ne connaît pas ; des homonymes restent des homonymes ; un QID écrit par le porteur prime. */
test("candidats : requête large pour les non-politiques, jamais pour départager des homonymes", () => {
  const liste = [{ id: "r", prenom: "Teddy", nom: "Riner" }, { id: "m", prenom: "Benoît", nom: "Mathieu" }, { id: "x", prenom: "Inconnu", nom: "Total" }];
  const strict = [{ p: "Q1", label: "Benoît Mathieu", img: "a.jpg" }, { p: "Q2", label: "Benoît Mathieu", img: "b.jpg" }];
  const large = [{ p: "Q9", label: "Teddy Riner", img: "t.jpg" }, { p: "Q1", label: "Benoît Mathieu", img: "a.jpg" }];
  const r = rapprocherCandidats(liste, strict, large);
  assert.deepEqual(r.map(x => [x.id, x.wikidata, x.image]), [["r", "Q9", "t.jpg"]]);
  assert.match(r.raisons.m, /homonymes/);
  assert.match(r.raisons.x, /aucun item/);
});

test("candidats : un QID écrit dans candidats.json est pris tel quel, sans rapprochement par le nom", () => {
  const liste = [{ id: "h", prenom: "Jean", nom: "Martin", wikidata: "Q42" }, { id: "s", prenom: "Ana", nom: "Sans", wikidata: "Q43" }];
  const r = rapprocherCandidats(liste, [{ p: "Q1", label: "Jean Martin", img: "faux.jpg" }], [], [{ p: "http://www.wikidata.org/entity/Q42", img: "vrai.jpg" }, { p: "Q43", img: null }]);
  assert.deepEqual(r.map(x => [x.id, x.wikidata, x.image]), [["h", "Q42", "vrai.jpg"]]);
  assert.match(r.raisons.s, /aucune image/);
});

test("vignette trop lourde : on redemande 120 px au lieu de refuser", () => {
  assert.equal(vignettePlusPetite("https://upload.wikimedia.org/x/thumb/a/ab/F.jpg/160px-F.jpg"), "https://upload.wikimedia.org/x/thumb/a/ab/F.jpg/120px-F.jpg");
  assert.equal(vignettePlusPetite("https://upload.wikimedia.org/x/F.jpg"), null);
  /* adresse reelle relevee le 17/11/2026 : Commons sert 250 px pour une demande de 160 */
  assert.equal(vignettePlusPetite("https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Roussel_Fabien_1.jpg/250px-Roussel_Fabien_1.jpg?utm_source=commons.wikimedia.org"),
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Roussel_Fabien_1.jpg/120px-Roussel_Fabien_1.jpg?utm_source=commons.wikimedia.org");
  assert.equal(vignettePlusPetite("https://upload.wikimedia.org/x/thumb/a/ab/F.jpg/120px-F.jpg"), null);
});

/* Robustesse (12/11/2026) : Wikidata et Commons en erreur. Faux fetch, aucune attente réelle. */
const rep = (status, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: { get: k => headers[k] ?? null } });
const sansAttente = { dormir: async () => {} };

test("appel : 429 puis 503 puis 200 = trois essais, et le résultat", async () => {
  const suite = [rep(429, { "retry-after": "1" }), rep(503), rep(200)]; let n = 0;
  const r = await appeler("https://x", {}, { ...sansAttente, fetchFn: async () => suite[n++] });
  assert.equal(r.status, 200); assert.equal(n, 3);
});

test("appel : une coupure réseau est rejouée ; trois échecs = une erreur", async () => {
  let n = 0;
  await assert.rejects(appeler("https://x", {}, { ...sansAttente, fetchFn: async () => { n++; throw new Error("ECONNRESET"); } }), /ECONNRESET/);
  assert.equal(n, 3);
});

test("appel : une erreur 400 n'est pas rejouée", async () => {
  let n = 0;
  await assert.rejects(appeler("https://x", {}, { ...sansAttente, fetchFn: async () => { n++; return rep(400); } }), /HTTP 400/);
  assert.equal(n, 1);
});

test("reprise de la veille : seulement des candidats toujours listés, jamais une photo retirée ni une licence fermée", () => {
  const ph = (licence = "CC BY-SA 4.0") => ({ data: "data:image/jpeg;base64,AA", auteur: "A", licence });
  const prec = { photos: { a: ph(), b: ph(), parti: ph(), ferme: ph("CC BY-NC 2.0"), vide: { auteur: "A", licence: "CC0" } } };
  const liste = [{ id: "a" }, { id: "b" }, { id: "ferme" }, { id: "vide" }];
  assert.deepEqual(Object.keys(photosReprises(prec, liste, new Set(["C:b"]))), ["a"]);
  assert.deepEqual(photosReprises(null, liste, new Set()), {});
});

test("sénateurs (16/12/2026, D27) : matricule P1808 ET nom de famille dans le libellé ; deux items pour un matricule, aucune photo", async () => {
  const { rapprocherSenateurs } = await import("../scripts/collecte-photos-elus.mjs");
  const sen = [{ id: "19591F", nom: "Iacovelli" }, { id: "11111A", nom: "Martin" }, { id: "22222B", nom: "Durand" }, { id: "33333C", nom: "Petit" }];
  const lignes = [
    { p: "http://www.wikidata.org/entity/Q1", v: "senateur/iacovelli_xavier19591f", img: "http://commons.wikimedia.org/wiki/Special:FilePath/X.jpg", label: "Xavier Iacovelli" },
    { p: "Q2", v: "senateur/martin_paul11111a", img: "img2", label: "Paul Lambert" },                       /* nom différent : refusé */
    { p: "Q3", v: "senateur/durand_luc22222b", img: "img3", label: "Luc Durand" },
    { p: "Q4", v: "senateur/durand_luc22222b", img: "img4", label: "Luc Durand" },                          /* deux items : refusé */
    { p: "Q5", v: "senateur-3eme-republique/petit_jean33333c", img: "img5", label: "Jean Petit" },           /* autre République */
  ];
  const r = rapprocherSenateurs(sen, lignes);
  assert.deepEqual(r.map(x => x.cle), ["S:19591F"]);
  assert.equal(r[0].dep, "senat");
});

/* 16/12/2026 (condition 5) : un fichier par sénateur et un index ; jamais un fichier national, jamais une clé douteuse. */
test("photos des sénateurs : un fichier par matricule et un index", () => {
  const ph = { data: "data:image/jpeg;base64,AA", auteur: "A", licence: "CC BY-SA 4.0" };
  const f = fichiersPhotosSenat({ "S:19591F": ph, "S:../x": ph, "PA1": ph }, "2026-12-16", { producteur: "W" });
  assert.deepEqual(Object.keys(f).sort(), ["19591F.json", "index.json"]);
  assert.deepEqual(f["index.json"].matricules, ["19591F"]);
  assert.equal(f["19591F.json"].photo.auteur, "A");
});

/* D27 v2 (ADR 0039, porteur, 25/12/2026) : une photo au logo d'un parti n'est jamais publiée, une photo non relue non plus. */
test("photos relues : seule une photo relue passe ; l'écartée est remplacée ou retirée ; la nouvelle attend", async () => {
  const { photosRelues } = await import("../scripts/collecte-photos-elus.mjs"), fs = await import("node:fs");
  const im = t => "http://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(t), c = (cle, t) => ({ cle, famille: "X", image: im(t) });
  const r = photosRelues([c("PA1", "Bonne photo.jpg"), c("PA2", "Meeting.jpg"), c("PA3", "Affiche.jpg"), c("PA4", "Nouvelle.jpg"), c("PA1", "bonne_photo.jpg")],
    { retenues: ["Bonne photo.jpg"], remplacees: { PA2: "Neutre (cropped).jpg" }, ecartees: { "Meeting.jpg": "m", "Affiche.jpg": "a" } });
  assert.deepEqual(r.gardes.map(x => decodeURIComponent(x.image.split("/").pop())), ["Bonne photo.jpg", "Neutre (cropped).jpg", "bonne_photo.jpg"]);
  assert.deepEqual([r.remplacees, r.ecartees, r.aRelire.map(x => x.cle)], [1, 1, ["PA4"]]);
  const l = JSON.parse(fs.readFileSync(new URL("../scripts/photos-relues.json", import.meta.url), "utf8")), e = new Set(Object.keys(l.ecartees));
  assert.ok(l.retenues.length > 600); assert.deepEqual([...l.retenues, ...Object.values(l.remplacees)].filter(x => e.has(x)), [], "aucun fichier à la fois retenu et écarté");
});

/* 29/12/2026 : Wikidata a coupe la reponse au milieu (« terminated »). La lecture du corps etait hors des reprises : 180 portraits de senateurs ont disparu du site. */
test("une reponse coupee pendant sa lecture se retente, et une coupure durable echoue", async () => {
  let n = 0; const coupe = { ok: true, status: 200, json: async () => { throw new TypeError("terminated"); } }, bon = { ok: true, status: 200, json: async () => ({ bien: 1 }) };
  const o = f => ({ ...sansAttente, lire: r => r.json(), fetchFn: async () => f(n++) });
  assert.deepEqual(await appeler("https://x", {}, o(i => (i < 2 ? coupe : bon))), { bien: 1 }); assert.equal(n, 3);
  n = 0; await assert.rejects(appeler("https://x", {}, o(() => coupe)), /terminated/); assert.equal(n, 3);
  const src = readFileSync(new URL("../scripts/collecte-photos-elus.mjs", import.meta.url), "utf8");
  assert.match(src, /async function sparql\(q\) \{\n {2}const j = await appeler\([^\n]*lire: x => x\.json\(\)/, "Wikidata : la lecture est dans les reprises");
});
