/* SANTÉ DES DONNÉES (02/12/2026) : trois dates jamais confondues (source, relevé, fait le plus récent), et une source
 * non collectée jamais dite « à jour ». Usage : node --test tests/sante-donnees.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import { FAMILLES, etatDesFamilles, etatDesSources, tableau, SEUIL_ANCIENNE } from "../scripts/sante-donnees.mjs";

const INDEX = { sources: {
  elus: { producteur: "Ministère de l'Intérieur", maj: "2026-08-11" },
  comptes: { producteur: "OFGL", maj: "2026-07-29" },
  deputes: { producteur: "Assemblée nationale", releve_le: "2026-12-01" },
  evenements: { producteur: "Repère", maj: "2026-12-01" },
  territoires: [{ producteur: "x" }],
} };
const JOURNAL = { execute_le: "2026-12-02T00:26:02Z", sources: [{ cle: "organes_an", ok: true }] };
const EVENEMENTS = { r: [{ d: "2026-07-20" }, { d: "2026-08-14" }] };
const etat = () => etatDesSources({ index: INDEX, journal: JOURNAL, evenements: EVENEMENTS, aujourdhui: "2026-12-02" });
const par = cle => etat().find(l => l.cle === cle);

test("santé — une source non collectée et datée d'août n'est jamais dite à jour", () => {
  const e = par("elus");
  assert.equal(e.collectee, false);
  assert.equal(e.source, "2026-08-11");
  assert.equal(e.releve, null, "aucune date de relevé inventée");
  assert.equal(e.age, 113);
  assert.match(e.etat, new RegExp(`ancienne \\(plus de ${SEUIL_ANCIENNE} jours\\)`));
});

test("santé — une source collectée garde sa date de relevé, sans date de source inventée", () => {
  const d = par("deputes");
  assert.equal(d.collectee, true);
  assert.equal(d.source, null);
  assert.equal(d.releve, "2026-12-01");
  assert.equal(d.etat, "collectée chaque jour");
});

test("santé — un fil republié le 01/12 mais dont le dernier fait date du 14/08 est mesuré sur le fait", () => {
  const f = par("evenements");
  assert.equal(f.source, "2026-12-01");
  assert.equal(f.faitRecent, "2026-08-14");
  assert.equal(f.age, 110);
  assert.match(f.etat, /ancienne/);
});

test("santé — le tableau écrit « non publiée », jamais une date à la place d'une autre", () => {
  const t = tableau(etat(), "2026-12-02");
  assert.match(t, /\| elus \| 2026-08-11 \| non publiée \| — \| 113 \|/);
  assert.match(t, /\| deputes \| non publiée \| 2026-12-01 \|/);
  assert.ok(!t.includes("territoires"), "une liste de producteurs sans date n'est pas une ligne");
});

test("santé — une publication annuelle se dit annuelle, pas « ancienne »", () => {
  assert.equal(par("comptes").etat, "publication annuelle du producteur");
});

test("santé — les maires relevés chaque jour (rne.py) ont leur propre ligne et leur propre date", () => {
  const index = { sources: { elus: { producteur: "Ministère de l'Intérieur", maj: "2026-08-11", maires_maj: "2026-11-20", maires_releves_le: "2026-12-02" } } };
  const l = etatDesSources({ index, journal: JOURNAL, evenements: null, aujourdhui: "2026-12-02" });
  const m = l.find(x => x.cle === "elus (maires et adjoints)");
  assert.ok(m, "ligne des maires absente");
  assert.equal(m.source, "2026-11-20");
  assert.equal(m.releve, "2026-12-02");
  assert.equal(m.collectee, true);
  assert.equal(l.find(x => x.cle === "elus (autres que les maires)").source, "2026-08-11");
});

test("santé — les autres élus relevés (rne_elus.py) ont leur ligne ; un département gardé à la version figée est une anomalie dite", () => {
  const locaux = { releve_le: "2026-12-02", intercos_maj: "2026-11-20", departements_maj: "2026-11-20", regions_maj: "2026-11-20",
    departements_gardes: { "77": { nom: "Seine-et-Marne", raison: "1 canton(s) du relevé non retrouvé(s) (X)" } }, departements_gardes_ailleurs: 3, regions_gardees: {} };
  const index = { sources: { elus: { producteur: "Ministère de l'Intérieur", maj: "2026-08-11", maires_maj: "2026-11-20", maires_releves_le: "2026-12-02", locaux } } };
  const l = etatDesSources({ index, journal: JOURNAL, evenements: null, aujourdhui: "2026-12-02" });
  const a = l.find(x => x.cle === "elus (intercommunalités, départements, régions)");
  assert.ok(a, "ligne des autres élus absente");
  assert.equal(a.source, "2026-11-20");
  assert.equal(a.releve, "2026-12-02");
  assert.equal(a.collectee, true);
  assert.match(a.etat, /anomalie : version du 2026-08-11 gardée pour Seine-et-Marne \(77\) : 1 canton\(s\) du relevé non retrouvé\(s\) \(X\) ; 3 autre\(s\) département\(s\) hors bêta/);
  const repli = l.find(x => x.cle === "elus (version figée, repli)");
  assert.ok(repli, "la version figée reste listée, comme repli");
  assert.equal(repli.source, "2026-08-11");
  /* Sans anomalie : rien d'inventé. */
  const ok = etatDesSources({ index: { sources: { elus: { ...index.sources.elus, locaux: { ...locaux, departements_gardes: {}, departements_gardes_ailleurs: 0 } } } }, journal: JOURNAL, evenements: null, aujourdhui: "2026-12-02" });
  assert.equal(ok.find(x => x.cle === "elus (intercommunalités, départements, régions)").etat, "collectée chaque jour (outils/rne_elus.py)");
});

test("santé — les familles publiées à part ont toutes un état ; une absente, une ancienne et une date manquante se disent", () => {
  const F = { "agenda-an.json": { source: { producteur: "Assemblée nationale", licence: "Licence Ouverte 2.0", releve_le: "2026-12-23" } },
    "calendrier-senat.json": { source: { producteur: "Sénat", licence: "x", releve_le: "2026-12-10" } },
    "senat/travaux/index.json": { genere_le: "2026-12-23", sources: { a: { producteur: "Sénat", licence: "x", maj: "Wed, 23 Dec 2026 05:12:00 GMT" } } },
    "sites-etat.json": { genere_le: "2026-12-23", source: { producteur: "SIG", licence: "Licence Ouverte 2.0", maj: "2026-12-01" } },
    "deliberations/meta.json": { maj: "2026-12-23", source: "texte" } };
  const l = etatDesFamilles({ aujourdhui: "2026-12-23", lire: f => { if (F[f]) return F[f]; throw Object.assign(new Error("x"), { code: "ENOENT" }); } });
  assert.equal(l.length, FAMILLES.length); assert.ok(l.every(x => x.etat));
  const de = c => l.find(x => x.cle === c);
  assert.equal(de("agenda de l'Assemblée").etat, "servie");
  assert.match(de("agenda du Sénat").etat, /^ancienne : relevé vieux de 13 jours, toujours servie/);
  assert.match(de("sénateurs").etat, /anomalie : absente de cette publication/);
  assert.deepEqual([de("sites de l'État").source, de("sites de l'État").releve], ["2026-12-01", "2026-12-23"], "deux dates, jamais confondues");
  assert.equal(de("travaux du Sénat").source, "2026-12-23", "date d'en-tête HTTP, vue « Wed, 23 De » à l'épreuve du 23/12");
  assert.match(de("délibérations").etat, /non écrit dans le fichier : producteur, licence/);
});
