/* SURVEILLANCE SOURCE PAR SOURCE (porteur, 15/12/2026, phase 1.3 du V8). Écrit AVANT le code.
 * Mesuré : la veille (veille-collecte.yml) dit si la COLLECTE vit ; l'alerte des étapes (alerte_collecte.mjs) dit si
 * une ÉTAPE avertit. Aucune ne disait qu'UNE source (par exemple l'agenda) échoue chaque jour pendant que les autres
 * passent : la collecte reste verte, la donnée vieillit.
 * Horloge FIGÉE dans ce test (--maintenant / argument `maintenant`) : aucune date calendaire ne dépend du jour où il tourne.
 * Propriétés :
 *   1. une source quotidienne sans réussite depuis plus de 48 h est en retard, et le retard la NOMME ;
 *   2. une source fraîche ne l'est pas ; une source figée ne l'est jamais par l'âge, seulement par deux échecs de suite ;
 *   3. l'état garde la dernière réussite à travers les échecs, et compte les échecs consécutifs ;
 *   4. une source absente du journal du jour garde son état (et vieillit) ;
 *   5. en ligne de commande : l'état est écrit, le retard est dit, aucune issue n'est touchée à sec. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { calculerEtat, SEUILS_HEURES } from "./../scripts/verifier-collectes.mjs";

const MAINTENANT = "2026-06-10T12:00:00Z";
const ilYa = h => new Date(Date.parse(MAINTENANT) - h * 3600e3).toISOString().slice(0, 19) + "Z";
const rec = (cle, ok, h, extra = {}) => ({ cle, titre: cle, cadence: "quotidienne", tentee_le: ilYa(h), ok, ...(ok ? {} : { erreur: "HTTP 503" }), ...extra });

test("une source quotidienne qui échoue depuis trois jours est en retard, et nommée", () => {
  const precedent = { v: 1, sources: { agenda_an: { titre: "Agenda", cadence: "quotidienne", derniere_reussite: ilYa(72), derniere_tentative: ilYa(24), echecs_consecutifs: 1, derniere_erreur: "HTTP 503" } } };
  const journal = { execute_le: ilYa(1), sources: [rec("agenda_an", false, 1), rec("scrutins_an", true, 1)] };
  const { etat, retards } = calculerEtat(precedent, journal, MAINTENANT);
  assert.deepEqual(retards.map(r => r.cle), ["agenda_an"]);
  assert.equal(etat.sources.agenda_an.derniere_reussite, ilYa(72), "la dernière réussite survit aux échecs");
  assert.equal(etat.sources.agenda_an.echecs_consecutifs, 2);
  assert.equal(etat.sources.scrutins_an.echecs_consecutifs, 0);
  assert.equal(etat.sources.scrutins_an.derniere_reussite, ilYa(1));
  assert.match(retards[0].pourquoi, /72 h|3 jours/);
});

test("le seuil d'une source quotidienne est 48 h : 47 h n'alerte pas, 49 h alerte", () => {
  assert.equal(SEUILS_HEURES.quotidienne, 48);
  for (const [h, attendu] of [[47, 0], [49, 1]]) {
    const precedent = { v: 1, sources: { senateurs: { titre: "Sénat", cadence: "quotidienne", derniere_reussite: ilYa(h), echecs_consecutifs: 0 } } };
    assert.equal(calculerEtat(precedent, { sources: [] }, MAINTENANT).retards.length, attendu, `${h} h`);
  }
});

test("une source sans cadence d'âge (figée) n'est en retard qu'après deux échecs de suite", () => {
  const figee = c => ({ ...rec("circos_bv", false, 1), cadence: "figee (decoupage de 2010)" });
  const p1 = { v: 1, sources: { circos_bv: { titre: "x", cadence: "figee (decoupage de 2010)", derniere_reussite: ilYa(24 * 300), echecs_consecutifs: 0 } } };
  assert.equal(calculerEtat(p1, { sources: [] }, MAINTENANT).retards.length, 0, "l'âge seul ne compte pas");
  const un = calculerEtat(p1, { sources: [figee()] }, MAINTENANT);
  assert.equal(un.retards.length, 0, "un échec");
  assert.equal(calculerEtat(un.etat, { sources: [figee()] }, MAINTENANT).retards.length, 1, "deux échecs de suite");
});

test("une source jamais réussie, deux fois en échec : en retard ; une source absente du journal garde son état", () => {
  const a = calculerEtat({}, { sources: [rec("nouvelle", false, 30)] }, MAINTENANT);
  assert.equal(a.etat.sources.nouvelle.derniere_reussite, null);
  const b = calculerEtat(a.etat, { sources: [rec("nouvelle", false, 1)] }, MAINTENANT);
  assert.deepEqual(b.retards.map(r => r.cle), ["nouvelle"]);
  const c = calculerEtat(b.etat, { sources: [] }, MAINTENANT);
  assert.equal(c.etat.sources.nouvelle.echecs_consecutifs, 2, "absente du journal : rien ne change");
});

test("en ligne de commande, à sec : l'état est écrit, le retard dit la source, aucune issue touchée", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vc-"));
  const etatF = path.join(dir, "etat_collectes.json"), journalF = path.join(dir, "journal.json");
  fs.writeFileSync(etatF, JSON.stringify({ v: 1, sources: { agenda_an: { titre: "Assemblée nationale — agenda", cadence: "quotidienne", derniere_reussite: ilYa(80), echecs_consecutifs: 3 } } }));
  fs.writeFileSync(journalF, JSON.stringify({ sources: [rec("agenda_an", false, 1)] }));
  const r = spawnSync("node", ["scripts/verifier-collectes.mjs", etatF, journalF, "--maintenant", MAINTENANT, "--a-sec"], { encoding: "utf8", env: { ...process.env, GH_TOKEN: "" } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /agenda_an/);
  assert.match(r.stdout, /à sec/);
  const etat = JSON.parse(fs.readFileSync(etatF, "utf8"));
  assert.equal(etat.sources.agenda_an.echecs_consecutifs, 4);
  assert.equal(etat.maj, MAINTENANT);
});
