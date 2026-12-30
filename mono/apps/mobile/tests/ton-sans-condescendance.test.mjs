/* LE TON (porteur, nuit du 29 au 30/12/2026) : pas de condescendance dans un texte affiché. « simplement », « pour faire simple »,
 * « en d'autres termes », « tout simplement », « évidemment », « bien sûr » laissent entendre que le lecteur aurait dû comprendre.
 * Seule exception : le libellé « Expliquer simplement », nom d'une fonction décidé par le porteur le 27/11/2026 (à trancher). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const RACINE = new URL("../src/", import.meta.url).pathname;
const fichiers = d => readdirSync(d).flatMap(f => { const c = join(d, f); return statSync(c).isDirectory() ? fichiers(c) : /\.(tsx|ts|json)$/.test(f) ? [c] : []; });
const sansCommentaires = s => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
const INTERDIT = /\b(simplement|pour faire simple|en d'autres termes|évidemment|bien sûr)\b/gi;

test("ton — aucun texte affiché ne dit au lecteur que c'est simple", () => {
  const fautes = [];
  for (const f of fichiers(RACINE)) {
    const texte = sansCommentaires(readFileSync(f, "utf8")).replace(/Expliquer simplement|expliquer-simplement/g, "");
    for (const m of texte.matchAll(INTERDIT)) fautes.push(`${f.replace(RACINE, "")} : « ${texte.slice(Math.max(0, m.index - 30), m.index + 25).replace(/\s+/g, " ")} »`);
  }
  assert.deepEqual(fautes, []);
});
