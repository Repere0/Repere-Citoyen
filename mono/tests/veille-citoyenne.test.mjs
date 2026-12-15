/* VEILLE CITOYENNE : UNE NOTE N'EST JAMAIS DATÉE DU FUTUR (porteur, 15/12/2026, phase 1.3 du V8). Écrit AVANT le code.
 * Mesuré : docs/obsidian/07-Veille/2026-12-16-texte-adopte-n-399… a été écrite par la synchro du 09/12/2026. Le flux de
 * l'Assemblée annonçait une date au 16/12 (date postérieure au relevé, pas une erreur de fuseau : la conversion à l'heure
 * de Paris est déjà faite). Une note datée du futur ment sur le moment où le texte était publié.
 * Horloge FIGÉE (argument `releve`). Propriétés : une date du flux postérieure au relevé classe la note au jour du
 * relevé et garde la date annoncée, écrite comme telle ; une date passée ou du jour est gardée telle quelle. */
import test from "node:test";
import assert from "node:assert/strict";
import { noteDeVeille } from "../../scripts/veille-citoyenne.mjs";

const item = date => ({ titre: "Texte adopté n° 399", lien: "https://www.assemblee-nationale.fr/17/ta/ta0399.asp", date });

test("une date du flux postérieure au relevé : note classée au jour du relevé, date annoncée écrite comme telle", () => {
  const n = noteDeVeille(item("2026-12-16"), "Assemblée nationale", "2026-12-09");
  assert.match(n.fichier, /^2026-12-09-/);
  assert.match(n.contenu, /^date: 2026-12-09$/m);
  assert.match(n.contenu, /^date_flux: 2026-12-16$/m);
  assert.match(n.contenu, /date annoncée par le flux.*16 décembre 2026.*postérieure au relevé du 9 décembre 2026/i);
  assert.doesNotMatch(n.contenu, /Publié le 2026-12-16/);
});

test("une date passée ou du jour est gardée, sans mention de date annoncée", () => {
  for (const d of ["2026-12-08", "2026-12-09"]) {
    const n = noteDeVeille(item(d), "Assemblée nationale", "2026-12-09");
    assert.ok(n.fichier.startsWith(d), d);
    assert.doesNotMatch(n.contenu, /date_flux|annoncée/);
  }
});
