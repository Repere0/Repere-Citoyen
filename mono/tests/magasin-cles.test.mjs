/* LES CLÉS DU MAGASIN (porteur, 09/12/2026 : « une dette qui doit être soldée »). Écrit AVANT le correctif.
 * Chaque clé que client.js passe au magasin (chargerSocle) doit être ADMISE par la garde unique (store.js) : une clé
 * refusée l'était EN SILENCE (ecrire levait, l'appelant avalait l'erreur), la donnée n'était jamais gardée, ni hors
 * ligne ni d'un écran à l'autre (« proj » le 30/09, « delib » le 09/12, puis les lots de questions et de scrutins).
 * Le test relit client.js : une clé ajoutée demain y passe aussi. Et aucun code de commune ne doit entrer (invariant 2). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { estDonneePublique } from "../packages/data-utils/src/store.js";

const SOURCE = fs.readFileSync("packages/data-utils/src/client.js", "utf8");
const VALEUR = { v: 1, source: { producteur: "x" }, donnees: [] };

function clesDeClient() {
  const pres = /FICHIERS_PRESIDENTIELLE\s*=\s*\{([^}]*)\}/.exec(SOURCE);
  const codesPres = pres ? [...pres[1].matchAll(/:\s*"([^"]+)"/g)].map(m => m[1]) : [];
  const cles = [];
  for (const m of SOURCE.matchAll(/chargerSocle\(\s*"([^"]*)"\s*(\+\s*([^,]+))?,/g)) {
    const [, debut, , suite] = m;
    if (!suite) cles.push(debut);
    else if (/FICHIERS_PRESIDENTIELLE/.test(suite)) for (const c of codesPres) cles.push(debut + c);
    else if (/lot/.test(suite)) cles.push(debut + "0", debut + "12", debut + "399");
    else if (/dep|code/.test(suite)) cles.push(debut + "77", debut + "2A", debut + "971", debut + "11");
    else if (/nomTravauxSenat/.test(suite)) cles.push(debut + "index", debut + "seances", debut + "textes-2025", debut + "questions-2026-12");
    else if (/nomRapportsPublics/.test(suite)) cles.push(debut + "index", debut + "2026");
    else if (/matricule/.test(suite)) cles.push(debut + "19591F", debut + "20032A");
    else cles.push(debut + "?");
  }
  return cles;
}

test("chaque clé que client.js passe au magasin est admise par la garde", () => {
  const cles = clesDeClient();
  assert.ok(cles.length >= 30, `${cles.length} clés relues`);
  const refusees = cles.filter(c => !estDonneePublique(c, VALEUR));
  assert.deepEqual(refusees, [], "clés refusées en silence : " + refusees.join(", "));
});

test("aucun code de commune n'entre jamais, quel que soit le préfixe", () => {
  for (const p of ["dep", "vote", "reg", "proj", "delib", "photos", "socle"])
    for (const commune of ["77373", "2A004", "75056"]) assert.equal(estDonneePublique(`${p}:${commune}`, VALEUR), false, `${p}:${commune}`);
  /* 16/12/2026 : le matricule d'un sénateur est cinq chiffres ET une lettre ; un code de commune n'est jamais admis. */
  for (const cle of ["sen-f:77373", "sen-p:75056", "sen-f:2A004", "sen-t:77373", "sen-t:index-77373", "sen-t:../x", "sen-f:19591F:77373", "rap-p:77373", "rap-p:2A004", "rap-p:../x"]) assert.equal(estDonneePublique(cle, VALEUR), false, cle);
  for (const cle of ["socle:QGL:77373", "socle:QEL:12345", "socle:QET:77288", "socle:QER:77288", "socle:SOLT:91228", "inconnu:77", "socle", "socle:"]) assert.equal(estDonneePublique(cle, VALEUR), false, cle);
});
