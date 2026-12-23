/* UN AGENDA QUI N'EST PAS DU JOUR LE DIT (porteur, 22/12/2026 : ne pas laisser croire qu'il est à jour ; invariant 9). */
import test from "node:test";
import assert from "node:assert/strict";
import { phraseAgendaAncien } from "../packages/core/src/calendrier.js";
const LE = new Date("2026-12-22T12:00:00Z");
test("agenda ancien : la date et l'âge, dès deux jours ; rien quand il est normal ou sans date", () => {
  assert.equal(phraseAgendaAncien("Sénat", "2026-12-20", LE), "Agenda du Sénat, dernière mise à jour : 20 décembre 2026 (il y a 2 jours). Il a pu changer depuis.");
  assert.match(phraseAgendaAncien("Assemblée nationale", "2026-12-19", LE), /^Agenda de l'Assemblée nationale, .*19 décembre 2026 \(il y a 3 jours\)/);
  assert.equal(phraseAgendaAncien("Sénat", "2026-12-21", LE), null);
  assert.equal(phraseAgendaAncien("Sénat", "2026-12-22", LE), null);
  assert.equal(phraseAgendaAncien("Sénat", undefined, LE), null);
});
