/* Les règles de langue du navigateur ne se chargent qu'au besoin (23/12/2026, ticket 212) : jusqu'à 171 ms de blocage sur
   chaque écran, dès qu'une commune était choisie. On compte les vraies créations, pas les mots du code. */
import test from "node:test";
import assert from "node:assert/strict";
let dates = 0, nombres = 0;
const Vrai = Intl.DateTimeFormat;
Intl.DateTimeFormat = function (...a) { dates++; return new Vrai(...a); };
const locale = Number.prototype.toLocaleString;
Number.prototype.toLocaleString = function (...a) { nombres++; return locale.apply(this, a); };
const { deriverAujourdhui, jourParis, minuteParis, ageReleve } = await import("../packages/core/src/index.js");
const ex = [1000, 1200, 1200, 1100, 1100, 1600, 1600];
const lire = () => deriverAujourdhui({ fiche: { nom: "Essai", circo: 1, comptes: { 2025: ex } }, commune: "00000", dep: "93", index: { agregats: [["Recettes"], ["Depenses"], ["Dette"]], sources: {} },
  projets: null, cat: null, pos: null, deputes: null, cal: null, agendaAN: null, evenements: null, maintenant: new Date("2026-12-23T11:00:00Z") });

test("les comptes ne se mettent en forme qu'à la lecture, une seule fois", () => {
  const avant = nombres, d = lire();
  assert.equal(nombres, avant, "aucun nombre mis en forme pour un écran qui ne lit pas les comptes");
  assert.equal(d.rapportDette.v, "16,0 mois de recettes"); assert.equal(d.rapportDette.an, "2025");
  const un = nombres; assert.ok(un > avant);
  assert.equal(d.rapportsComptes, d.rapportsComptes); assert.equal(nombres, un);
  assert.equal({ ...d }.rapportDette.v, "16,0 mois de recettes", "l'ancien site recopie l'objet");
});

test("l'heure de Paris : un seul formateur pour tous les appels", () => {
  for (let i = 0; i < 20; i++) { jourParis(new Date()); minuteParis(new Date()); ageReleve("2026-12-20", new Date()); }
  assert.ok(dates <= 1, `${dates} formateurs créés`);
});

test("mêmes valeurs qu'avant : été, hiver, minuit, fin d'année", () => {
  for (const [t, jour, minute] of [["2026-07-01T22:30:00Z", "2026-07-02", "2026-07-02T00:30"], ["2026-12-31T23:00:00Z", "2027-01-01", "2027-01-01T00:00"],
    ["2026-03-29T01:00:00Z", "2026-03-29", "2026-03-29T03:00"], ["2026-12-23T11:05:00Z", "2026-12-23", "2026-12-23T12:05"]]) {
    assert.equal(jourParis(new Date(t)), jour); assert.equal(minuteParis(new Date(t)), minute);
    assert.equal(jourParis(new Date(t)), new Vrai("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t)));
  }
});
