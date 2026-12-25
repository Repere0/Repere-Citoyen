/* Candidatures déclarées (ADR 0038), présidentielles depuis 1965, dernière visite (ADR 0037). Porteur, 25/12/2026. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { faitsDuTour, parAnnee } from "../../../packages/core/src/presidentielles-passees.js";
import { valideProfil } from "../../../packages/core/src/profil.js";
import { nouveautes } from "../../../packages/core/src/alertes.js";
const lire = f => JSON.parse(readFileSync(new URL(`../src/lib/${f}`, import.meta.url), "utf8"));
const JOUR = /^20\d\d-\d\d-\d\d$/;

test("candidatures déclarées : la même forme pour chaque ligne, une source datée, aucun champ de plus", () => {
  const { declares, retraits, relueLe } = lire("candidats-declares.json");
  assert.match(relueLe, JOUR); assert.ok(declares.length >= 20);
  for (const c of declares) {
    const qui = `${c.prenom} ${c.nom}`;
    assert.deepEqual(Object.keys(c), ["prenom", "nom", "etiquette", "date", "condition", "source", ...(c.autres ? ["autres"] : [])], qui);
    /* 25/12/2026 (porteur) : un nom que LCP dit « potentiel » n'entre qu'avec deux autres médias distincts. */
    if (c.autres) { assert.ok(new Set(c.autres.map(s => s.nom)).size >= 2, qui); assert.ok(!c.autres.some(s => /LCP/.test(s.nom)), qui); }
    assert.equal(typeof c.condition, "boolean", qui); assert.ok(c.etiquette === null || c.etiquette.length > 1, qui);
    assert.ok(c.date === null || (JOUR.test(c.date) && c.date <= relueLe && c.source.date >= c.date), `${qui} : la source est du jour de la déclaration ou après`);
  }
  for (const r of retraits) { assert.deepEqual(Object.keys(r), ["prenom", "nom", "date", "source"], r.nom); assert.match(r.date, JOUR); }
  for (const { nom, s } of [...declares, ...retraits].flatMap(c => [c.source, ...(c.autres || [])].map(s => ({ nom: c.nom, s })))) { assert.deepEqual(Object.keys(s), ["nom", "url", "date"], nom); assert.match(s.url, /^https:\/\//, nom); assert.match(s.date, JOUR, nom); }
  const noms = [...declares, ...retraits].map(c => c.prenom + c.nom); assert.equal(new Set(noms).size, noms.length, "personne n'est à la fois déclaré et retiré, ni en double");
});

test("présidentielles depuis 1965 : onze élections, vingt-deux tours, chaque chiffre avec sa décision", () => {
  const { tours } = lire("presidentielles-passees.json"), a = parAnnee(tours);
  assert.deepEqual(a.map(x => x.annee), [2022, 2017, 2012, 2007, 2002, 1995, 1988, 1981, 1974, 1969, 1965]);
  assert.ok(a.every(x => x.tours.map(t => t.tour).join() === "1,2")); assert.equal(new Set(tours.map(t => t.url)).size, 22);
  for (const t of tours) {
    const q = `${t.annee}, tour ${t.tour}`;
    assert.ok(t.inscrits > t.votants && t.votants > t.exprimes && t.exprimes > t.inscrits / 2, q);
    assert.ok(t.blancs === null || t.blancs <= t.votants - t.exprimes, q); assert.equal(t.blancs !== null, t.annee >= 2017, q);
    assert.match(t.url, new RegExp(`^https://www\\.conseil-constitutionnel\\.fr/decision/${t.annee}/`), q); assert.ok(t.rendueLe.startsWith(String(t.annee)), q);
  }
  /* Relu à la main dans la décision 2002-111 PDR. */
  const f = faitsDuTour(a.find(x => x.annee === 2002).tours[1]).join(" ").replace(/\s/g, " ");
  assert.match(f, /Participation : 79,7 %\. Abstention : 20,3 %\. 41 191 169 inscrits, 32 832 295 votants\. 31 062 988 suffrages exprimés ; 1 769 307 blancs et nuls\./);
});

test("dernière visite : un jour, seulement avec un sujet choisi ; illisible ou futur ignoré", () => {
  const v = "2026-12-20";
  assert.equal(valideProfil({ alertes: ["votes"], vuLe: v }).vuLe, v);
  for (const p of [{ alertes: [], vuLe: v }, { vuLe: v }, { alertes: ["votes"], vuLe: "2026-12-20T10:00" }, { alertes: ["votes"], vuLe: "2026-02-31" }, { alertes: ["votes"] }]) assert.equal(valideProfil(p).vuLe, null, JSON.stringify(p));
  const s = d => ({ n: d, d, t: "vote" }), scrutins = [s("2026-12-10"), s("2026-12-15"), s("2026-12-24")], n = depuis => nouveautes({ sujets: ["votes"], aujourdhui: "2026-12-25", scrutins, depuis }).map(x => x.d);
  assert.deepEqual(n("2026-12-15"), ["2026-12-24", "2026-12-15"], "le jour de la visite compte : un fait du jour a pu être publié après elle");
  assert.deepEqual(n("2026-12-23"), ["2026-12-24"]);
  for (const d of [null, "2027-01-01", "hier"]) assert.deepEqual(n(d), ["2026-12-24"], String(d));
});

/* 25/12/2026 (porteur) : « interdit : bouton partager dans l'interface, carte de partage dessinée pour circuler, bouton Tweeter le vote de X ». */
test("aucun écran d'un élu, d'un groupe, d'un vote ou d'un candidat ne propose de partager", () => {
  const ECRANS = ["app/elu.tsx", "app/senateur.tsx", "app/annuaire-fiche.tsx", "app/vote.tsx", "app/groupe.tsx", "app/scrutins.tsx", "app/candidats.tsx", "app/elus.tsx", "ui/votes-depute.tsx", "ui/questions-depute.tsx", "ui/candidats-declares.tsx", "ui/senat-travaux.tsx"];
  const fautes = ECRANS.filter(f => /Share\.share|PartagerCarte|BoutonPartager|PartagerTexte|usePartageStory|navigator\.share|(twitter|x)\.com\/intent|wa\.me/.test(readFileSync(new URL("../src/" + f, import.meta.url), "utf8")));
  assert.deepEqual(fautes, []);
});
