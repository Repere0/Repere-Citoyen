/* CHAINE D'APPROVISIONNEMENT (01/12/2026, mega-patch securite, lot B).
 *
 * CONFUSION DE DEPENDANCES. La portee npm `@repere` appartient a un tiers sans rapport (paquet public
 * @repere/core 0.2.3, projet repere-ui/repere, cree le 02/01/2026 ; verifie par `npm view` le 01/12/2026). Nos
 * paquets @repere/* sont locaux. Un `npm install` sans verrou, ou un verrou regenere, pourrait aller chercher
 * le paquet du tiers — ou un @repere/data-utils qu'il publierait demain — et l'executer pendant le build.
 * Deux gardes :
 *   1. chaque verrou ne resout @repere/* que vers un dossier local (lien npm, `link:` ou `workspace:` pnpm) ;
 *   2. un .npmrc envoie la portee @repere vers un registre en `.invalid` (domaine reserve, qui ne resout jamais) :
 *      toute resolution distante ECHOUE au lieu de telecharger. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const MONO = join(dirname(fileURLToPath(import.meta.url)), "..");
const lire = f => readFileSync(join(MONO, f), "utf8");

export function resolutionsDistantesNpm(verrou) {
  return Object.entries(verrou.packages || {})
    .filter(([cle]) => /(^|\/)node_modules\/@repere\/[^/]+$/.test(cle))
    .filter(([, v]) => !(v.link === true && typeof v.resolved === "string" && !/^https?:/.test(v.resolved)))
    .map(([cle, v]) => `${cle} -> ${v.resolved || v.version}`);
}
export function resolutionsDistantesPnpm(texte) {
  return [...texte.matchAll(/^\s+'?(@repere\/[\w-]+)'?:\s*\n\s+specifier:[^\n]*\n\s+version:\s*([^\n]+)/gm)]
    .filter(m => !/^(link:|workspace:|file:)/.test(m[2].trim())).map(m => `${m[1]} -> ${m[2].trim()}`);
}

test("les verrous ne resolvent @repere/* que vers nos dossiers locaux", () => {
  const npm = JSON.parse(lire("apps/mobile/package-lock.json"));
  assert.deepEqual(resolutionsDistantesNpm(npm), []);
  assert.ok(Object.keys(npm.packages).some(k => k.endsWith("node_modules/@repere/core")), "le verrou npm est bien lu");
  const pnpm = lire("pnpm-lock.yaml");
  assert.ok(/@repere\/core/.test(pnpm), "le verrou pnpm est bien lu");
  const lues = [...pnpm.matchAll(/^\s+'?@repere\/[\w-]+'?:\s*\n\s+specifier:/gm)].length;
  assert.ok(lues >= 3, `trop peu d'entrees @repere lues dans pnpm-lock.yaml (${lues}) : la forme du verrou a change`);
  assert.deepEqual(resolutionsDistantesPnpm(pnpm), []);
});

test("la garde attrape un verrou empoisonne (preuve qu'elle n'est pas vide)", () => {
  const empoisonne = { packages: { "node_modules/@repere/core": { version: "0.2.3", resolved: "https://registry.npmjs.org/@repere/core/-/core-0.2.3.tgz" } } };
  assert.equal(resolutionsDistantesNpm(empoisonne).length, 1);
  const pnpm = "importers:\n  apps/web:\n    dependencies:\n      '@repere/core':\n        specifier: ^0.2.0\n        version: 0.2.3\n";
  assert.equal(resolutionsDistantesPnpm(pnpm).length, 1);
});

test("un .npmrc envoie la portee @repere vers un registre qui ne resout jamais, a cote de chaque verrou", () => {
  for (const d of [".", "apps/mobile"]) {
    const f = join(MONO, d, ".npmrc");
    assert.ok(existsSync(f), `${d}/.npmrc absent`);
    assert.match(readFileSync(f, "utf8"), /^@repere:registry=https:\/\/[a-z-]+\.invalid\/?$/m, `${d}/.npmrc : portee @repere non neutralisee`);
  }
});

test("nos paquets @repere/* restent prives (jamais publiables par erreur)", () => {
  for (const p of readdirSync(join(MONO, "packages"))) {
    const f = join(MONO, "packages", p, "package.json");
    if (!existsSync(f)) continue;
    const j = JSON.parse(readFileSync(f, "utf8"));
    if (String(j.name).startsWith("@repere/")) assert.equal(j.private, true, `${j.name} n'est pas "private": true`);
  }
});
