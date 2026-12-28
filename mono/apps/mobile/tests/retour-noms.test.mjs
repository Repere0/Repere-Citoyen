/* LE BOUTON RETOUR NOMME TOUJOURS L'ÉCRAN OÙ L'ON REVIENT (audit V4, 4.2, 15/12/2026).
 * Mesuré : un écran absent de la table NOMS de ui/retour.tsx donnait le libellé « Retour », et le lecteur d'écran
 * entendait « Revenir à l'écran Retour ». Neuf écrans manquaient, dont l'onglet « Outils », d'où l'on ouvre des pages.
 * Propriété gardée : chaque écran de src/app (onglets compris) a un nom dans la table ; le contrôle relit le dossier
 * des écrans lui-même, pas une liste écrite à la main. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const ici = new URL("../src/", import.meta.url);
const source = readFileSync(new URL("ui/retour.tsx", ici), "utf8");
const table = source.slice(source.indexOf("const NOMS"), source.indexOf("};", source.indexOf("const NOMS")));
const cles = new Set([...table.matchAll(/(?:"([+a-z0-9-]+)"|\b([a-z0-9]+))\s*:/g)].map(m => m[1] || m[2]));
const ecrans = d => readdirSync(new URL(d, ici)).filter(f => f.endsWith(".tsx") && !f.startsWith("_")).map(f => f.replace(/\.tsx$/, ""));
/* dev-impact : rien hors développement (__DEV__), jamais une destination de retour en production. */
const HORS_PRODUCTION = new Set(["dev-impact"]);

test("chaque écran a un nom pour le bouton retour", () => {
  const manquants = [...ecrans("app/"), ...ecrans("app/(onglets)/")].filter(e => !HORS_PRODUCTION.has(e) && !cles.has(e));
  assert.deepEqual(manquants, [], `écrans sans nom dans NOMS (ui/retour.tsx) : ${manquants.join(", ")}`);
});
