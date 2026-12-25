// Briefing de la semaine (porteur, 09/12/2026, lot 2 de la V2) : une règle fixe, écrite à l'écran, jamais l'importance.
import { test } from "node:test";
import assert from "node:assert/strict";
import { briefingHebdo, phraseBriefing, publieCesJours, nouveautes, BRIEFING_MAX } from "../packages/core/src/index.js";

const J = "2026-12-09";
const vote = (n, d) => ({ n: String(n), d, t: `Scrutin ${n}` });
const delib = (id, date) => ({ id, date, sujet: `Délibération ${id}` });
const budget = (id, d) => ({ id, d, t: `Budget primitif ${id} voté` });

test("fenêtre : 7 jours, aujourd'hui compris ; ni le 8e jour, ni une date future, ni une date illisible", () => {
  assert.equal(publieCesJours("2026-12-09", J), true);
  assert.equal(publieCesJours("2026-12-03", J), true);
  assert.equal(publieCesJours("2026-12-02", J), false);
  assert.equal(publieCesJours("2026-12-10", J), false);
  assert.equal(publieCesJours("09/12/2026", J), false);
  /* Les alertes gardent la même règle (une seule fonction pour « cette semaine »). */
  assert.equal(nouveautes({ sujets: ["votes"], aujourdhui: J, scrutins: [vote(1, "2026-12-02"), vote(2, "2026-12-03")] }).length, 1);
});

test("2 places par sorte d'abord, puis les plus récentes, 5 au plus, de la plus récente à la plus ancienne", () => {
  const b = briefingHebdo({ aujourdhui: J,
    scrutins: [vote(1, "2026-12-09"), vote(2, "2026-12-09"), vote(3, "2026-12-08"), vote(4, "2026-12-08")],
    deliberations: [delib("a", "2026-12-04")],
    evenements: [budget("x", "2026-12-03")] });
  assert.equal(b.elements.length, BRIEFING_MAX);
  /* La délibération et le budget, plus anciens, ont leur place : 4 votes ne prennent pas tout. */
  assert.deepEqual(b.elements.map(e => e.sorte), ["vote", "vote", "vote", "deliberation", "budget"]);
  assert.deepEqual(b.elements.map(e => e.d), ["2026-12-09", "2026-12-09", "2026-12-08", "2026-12-04", "2026-12-03"]);
  assert.equal(b.complet, true);
});

test("même entrée, même briefing, quel que soit l'ordre des fichiers (à date égale : sorte, puis texte)", () => {
  const sc = [vote(7, "2026-12-08"), vote(5, "2026-12-08"), vote(6, "2026-12-08")];
  const a = briefingHebdo({ aujourdhui: J, scrutins: sc });
  const b = briefingHebdo({ aujourdhui: J, scrutins: [...sc].reverse() });
  assert.deepEqual(a, b);
});

test("seul le fil éditorial au thème Budget compte comme budget ; hors fenêtre, rien", () => {
  const b = briefingHebdo({ aujourdhui: J, evenements: [{ id: "e", d: J, t: "Inauguration de la médiathèque" }, budget("v", "2026-11-20")] });
  assert.equal(b.elements.length, 0);
});

test("doctrine du vide : aucune, une, deux publications sont dites, jamais complétées", () => {
  const b = briefingHebdo({ aujourdhui: J, deliberations: [delib("a", J)] });
  assert.equal(b.elements.length, 1);
  assert.equal(b.complet, false);
  assert.match(phraseBriefing(0), /^Repère n'a rien à montrer pour ces 7 derniers jours[^]*Cela ne signifie pas/);
  assert.equal(phraseBriefing(1), "Seulement une publication ces 7 derniers jours.");
  assert.equal(phraseBriefing(4), "4 publications ces 7 derniers jours.");
});
