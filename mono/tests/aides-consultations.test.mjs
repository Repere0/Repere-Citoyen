/* Aides de la Région et consultations (Bloc 4, 25/12/2026) : lignes d'essai construites, jamais publiées. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { AIDES, horsIdf, jourParis, lireAides, lireConsultations } from "../scripts/collecte-aides-consultations.mjs";

const aide = (ref, plus = {}) => ({ reference_administrative: ref, nom_de_l_aide_de_la_demarche: `<b>Essai</b> ${ref}`, url_descriptif: `https://www.iledefrance.fr/aides/${ref}`, date_cloture: null, montant: "1 000 €", ...plus });
test("aides : les sept retenues et elles seules, sans montant ; close ou absente, elle part et c'est dit", () => {
  const r = lireAides([aide("119"), aide("200", { date_cloture: "2027-02-21T23:00:00+00:00" }), aide("409", { date_cloture: "2026-12-24T22:00:00+00:00" }), aide("999"), aide("507", { url_descriptif: "javascript:alert(1)" })], "2026-12-25");
  assert.equal(Object.keys(AIDES).length, 7);
  assert.deepEqual(r.liste.map(x => [x.ref, x.fin]), [["119", null], ["200", "2027-02-22"]]);
  assert.deepEqual(Object.keys(r.liste[0]), ["ref", "nom", "pour", "fin", "url"]); assert.equal(r.liste[0].nom, "Essai 119");
  assert.equal(r.ecartees.length, 5); assert.doesNotMatch(JSON.stringify(r.liste) + JSON.stringify(AIDES), /€|euros/);
});
const item = (titre, debut, fin, plus = "") => `<item><title>${titre}</title><link>https://www.vie-publique.fr/x</link><autorite-pilote>Ministère d&#039;essai</autorite-pilote><URL>&lt;a href="https://exemple.gouv.fr/c"&gt;voir&lt;/a&gt;</URL><date-consultation>&lt;time datetime="${debut}T12:00:00Z"&gt;a&lt;/time&gt; &lt;time datetime="${fin}T12:00:00Z"&gt;b&lt;/time&gt;</date-consultation>${plus}</item>`;
test("consultations : toutes les ouvertes, titre entier, par clôture ; seul un territoire hors Île-de-France écarte", () => {
  const long = "Projet d&#039;arrêté " + "relatif aux certificats d’économies d’énergie ".repeat(8).trim();
  const r = lireConsultations([item(long, "2026-12-01", "2027-01-20"), item("Aérodrome de Marseille-Provence", "2026-12-01", "2027-03-15"), item("Bruit de Paris-Orly", "2026-12-01", "2026-12-25"), item("Close", "2026-11-01", "2026-12-24"), item("À venir", "2027-01-02", "2027-02-01")].join(""), "2026-12-25");
  assert.equal(r.lus, 5); assert.deepEqual(r.liste.map(x => x.fin), ["2026-12-25", "2027-01-20"]);
  assert.ok(r.liste[1].titre.length > 300 && !/&|’/.test(r.liste[1].titre)); assert.equal(r.liste[0].url, "https://exemple.gouv.fr/c"); assert.equal(r.liste[0].organisme, "Ministère d'essai");
  assert.match(r.ecartees.join(), /hors Île-de-France \((Marseille|Provence)\)/);
});
test("territoires : la majuscule compte, un mot courant n'écarte rien", () => {
  for (const t of ["Vente par lot de bois", "Réseau de chaleur (France métropolitaine)", "Plage de la seine", "Île-de-France", "Val-de-Marne et Seine-et-Marne", "Val-d'Oise", "Loi sur la manche des outils"]) assert.equal(horsIdf(t), null, t);
  for (const t of ["Parc éolien du Pas-de-Calais", "Région Bretagne", "Réunion publique à Lyon"]) assert.ok(horsIdf(t), t);
  assert.equal(jourParis("2027-01-31T23:30:00Z"), "2027-02-01");
});
