/* UNE FAMILLE DE DONNÉES QUI N'EST PAS DU JOUR LE DIT (porteur, 22/12/2026 : même signal que l'agenda ; invariant 9). */
import test from "node:test";
import assert from "node:assert/strict";
import { phraseReleveAncien, phraseAgendaAncien } from "../packages/core/src/calendrier.js";
const LE = new Date("2026-12-22T12:00:00Z");
test("relevé ancien : la famille, la date et l'âge dès deux jours ; rien quand il est normal, futur ou sans date", () => {
  assert.equal(phraseReleveAncien("Questions écrites", "2026-12-20", LE), "Questions écrites, dernière mise à jour : 20 décembre 2026 (il y a 2 jours). Des changements plus récents peuvent manquer.");
  for (const d of ["2026-12-21", "2026-12-22", "2026-12-25", undefined, null, "", "hier"]) assert.equal(phraseReleveAncien("Photos", d, LE), null, String(d));
});
test("l'agenda garde sa phrase", () => assert.match(phraseAgendaAncien("Sénat", "2026-12-20", LE), /20 décembre 2026 \(il y a 2 jours\)\. Il a pu changer depuis\.$/));
