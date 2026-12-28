/* L'AUDIT DES FICHES D'ÉLUS (porteur, 26/12/2026) : chaque défaut possible est nommé, et le rapport ne dit jamais combien une personne vote. */
import test from "node:test";
import assert from "node:assert/strict";
import { auditer, enCsv } from "../../scripts/audit-matching.mjs";

const d = (prenom, nom, acteurRef) => ({ prenom, nom, acteurRef });
const DONNEES = () => ({
  "deputes.json": { deputes: { "01-1": d("Ève", "Bonne", "PA1"), "01-2": d("Jean", "Double", "PA2"), "02-1": d("Jean", "Double", "PA3"), "02-2": d("Luc", "Sansref", null), "02-3": d("Ana", "Autrenom", "PA5"), "03-1": d("Zoé", "Horsligne", "PA6"), "02-4": d("Neuf", "Recent", "PA7") } },
  "scrutins.json": { scrutins: [{ n: "9", d: "2026-12-01" }] },
  "scrutins/01.json": { d: "01", positions: { 9: { PA1: "p", PA2: "c" } } }, "scrutins/02.json": { d: "02", positions: { 9: { PA3: "p", PA5: "a" } } },
  "scrutins-index.json": { total_publics: 60, taille_lot: 50 },
  "scrutins-details/0001.json": { scrutins: [{ groupes: [{ positions: [{ a: "PA1", n: "BONNE Eve" }, { a: "PA5", n: "Paul Tiers" }] }] }] },
  "scrutins-details/0000.json": { scrutins: [{ groupes: [{ positions: [{ a: "PA2", n: "Jean Double" }, { a: "PA3", n: "Jean Double" }, { a: "PA6", n: "Zoé Horsligne" }] }] }] },
  "senateurs.json": { senateurs: [{ id: "12345A", prenom: "Marc", nom: "Juste" }, { id: "12346B", prenom: "Lia", nom: "Croisée" }, { id: "x", prenom: "Max", nom: "Malformé" }, { id: "12347C", prenom: "Ida", nom: "Vide" }] },
  "senat/senateurs/12345A.json": { matricule: "12345A", senateur: { prenom: "Marc", nom: "JUSTE" } }, "senat/senateurs/12346B.json": { matricule: "12346B", senateur: { prenom: "Autre", nom: "Personne" } },
});
const lancer = async (x = DONNEES()) => Object.fromEntries((await auditer(async f => { if (!x[f]) throw new Error("404 " + f); return x[f]; })).map(l => [l.nom, l]));

test("chaque cas a son verdict et sa raison", async () => {
  const r = await lancer();
  assert.equal(r["Ève Bonne"].matching, "ok");
  assert.deepEqual([r["Jean Double"].matching, /homonyme/.test(r["Jean Double"].raison)], ["ambiguous", true]);
  assert.deepEqual([r["Luc Sansref"].matching, /aucun identifiant/.test(r["Luc Sansref"].raison)], ["fail", true]);
  assert.deepEqual([r["Ana Autrenom"].matching, /Paul Tiers/.test(r["Ana Autrenom"].raison)], ["fail", true]);
  assert.deepEqual([r["Zoé Horsligne"].matching, /département 03 non lus/.test(r["Zoé Horsligne"].raison)], ["fail", true]);
  assert.deepEqual([r["Neuf Recent"].matching, /mandat récent/.test(r["Neuf Recent"].raison)], ["ambiguous", true]);
  assert.equal(r["Marc Juste"].matching, "ok");
  assert.match(r["Lia Croisée"].raison, /autre nom.*Autre Personne/); assert.match(r["Max Malformé"].raison, /mal formé/); assert.match(r["Ida Vide"].raison, /sans fichier/);
});

test("le défaut du 25/12/2026 est vu : si les votes de chacun étaient lus dans un seul département, presque tout le monde échouerait", async () => {
  const x = DONNEES(); delete x["scrutins/01.json"];
  assert.equal((await lancer(x))["Ève Bonne"].matching, "fail");
});

test("le CSV : colonnes, accents, et ni nombre ni liste de votes (invariant 8)", async () => {
  const csv = enCsv(Object.values(await lancer()));
  assert.ok(csv.startsWith("\uFEFFchambre;nom;fiche;matching;raison\r\n"));
  assert.doesNotMatch(csv, /\d+ (votes?|scrutins?|positions?)|pr[ée]sen|absen(t|ce)/i);
  assert.match(enCsv([{ chambre: "x", nom: "=1+1", fiche: "a;b", matching: "ok", raison: 'dit "oui"' }]), /x;'=1\+1;"a;b";ok;"dit ""oui"""/);
});
