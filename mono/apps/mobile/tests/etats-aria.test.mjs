/* ÉTATS ARIA — 02/12/2026.
 *
 * react-native-web ne lit PAS accessibilityState : createDOMProps ne traduit que
 * les props aria-* et accessibility<Nom> (vérifié dans
 * node_modules/react-native-web/dist/modules/createDOMProps/index.js). Sur le
 * web, un état écrit seulement dans accessibilityState n'est donc jamais annoncé
 * au lecteur d'écran : un bloc replié ne dit pas qu'il est replié, l'onglet
 * choisi ne dit pas qu'il est choisi.
 *
 * Règle gardée ici : tout élément qui porte accessibilityState porte aussi,
 * pour chaque état, son jumeau ARIA. accessibilityState reste pour iOS et
 * Android.
 *   expanded -> aria-expanded
 *   checked  -> aria-checked
 *   selected -> aria-pressed (bouton) ; aria-selected (tab, option, row,
 *               gridcell) ; aria-checked (radio, checkbox, switch)
 *   disabled -> aria-disabled, ou la prop disabled d'un Pressable (Pressable la
 *               traduit lui-même en aria-disabled)
 *
 * L'état « selected » sur un bouton s'écrit aria-pressed : la norme ARIA ne
 * prévoit pas aria-selected sur un bouton. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const SRC = path.resolve(import.meta.dirname, "..", "src");

/* Composants qui reçoivent l'état par une prop et le recopient eux-mêmes :
   la règle est vérifiée chez eux à la main, une fois. */
const RELAIS = new Map([
  ["ui/pression.tsx", "etat ne reçoit que { checked } (un seul appelant) ; aria-checked={etat?.checked} le recopie"],
]);

function fichiers(d, acc = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) fichiers(p, acc); else if (p.endsWith(".tsx")) acc.push(p);
  }
  return acc;
}

/* La balise ouvrante qui contient l'index i : du « < » qui la commence au « > »
   qui la ferme, en sautant les accolades JSX. */
function balise(s, i) {
  let a = i;
  while (a > 0 && !(s[a] === "<" && /[A-Z]/.test(s[a + 1]))) a--;
  let p = 0, b = a + 1;
  for (; b < s.length; b++) {
    const c = s[b];
    if (c === "{") p++; else if (c === "}") p--; else if (c === ">" && p === 0) break;
  }
  return s.slice(a, b + 1);
}

/* Le texte de la valeur accessibilityState={ ... }, accolades équilibrées. */
function valeur(s, i) {
  const d = s.indexOf("{", i);
  let p = 0, b = d;
  for (; b < s.length; b++) { if (s[b] === "{") p++; else if (s[b] === "}" && --p === 0) break; }
  return s.slice(d + 1, b);
}

export function manques(source) {
  const sortie = [];
  let i = -1;
  while ((i = source.indexOf("accessibilityState=", i + 1)) >= 0) {
    const el = balise(source, i);
    const etat = valeur(source, i);
    const ligne = source.slice(0, i).split("\n").length;
    const cles = [...etat.matchAll(/\b(expanded|checked|selected|disabled|busy)\s*:/g)].map(m => m[1]);
    if (cles.length === 0) { sortie.push(`${ligne}: état non littéral (${etat.trim()})`); continue; }
    const role = (el.match(/accessibilityRole="(\w+)"/) || [])[1] || null;
    const a = nom => new RegExp(`\\s${nom}=`).test(el);
    for (const k of new Set(cles)) {
      let ok;
      if (k === "expanded") ok = a("aria-expanded");
      else if (k === "checked") ok = a("aria-checked");
      else if (k === "busy") ok = a("aria-busy");
      else if (k === "disabled") ok = a("aria-disabled") || (/^<Pressable\b/.test(el) && a("disabled"));
      else if (role === "button") ok = a("aria-pressed");
      else if (["tab", "option", "row", "gridcell"].includes(role)) ok = a("aria-selected");
      else if (["radio", "checkbox", "switch"].includes(role)) ok = a("aria-checked");
      else ok = a("aria-pressed") || a("aria-selected") || a("aria-checked");
      if (!ok) sortie.push(`${ligne}: ${k} (rôle ${role || "dynamique"}) sans jumeau ARIA`);
    }
  }
  return sortie;
}

test("a11y web — tout accessibilityState a son jumeau aria-* (react-native-web ne lit pas accessibilityState)", () => {
  const fautes = [];
  for (const f of fichiers(SRC)) {
    const rel = path.relative(SRC, f).split(path.sep).join("/");
    if (RELAIS.has(rel)) continue;
    for (const m of manques(fs.readFileSync(f, "utf8"))) fautes.push(`${rel}:${m}`);
  }
  assert.deepEqual(fautes, [], "états invisibles sur le web :\n" + fautes.join("\n"));
});

test("a11y web — le relais Pression ne reçoit que l'état checked, qu'il recopie", () => {
  const p = fs.readFileSync(path.join(SRC, "ui/pression.tsx"), "utf8");
  assert.ok(/aria-checked=\{etat\?\.checked\}/.test(p), "pression.tsx ne recopie plus aria-checked");
  const appels = fichiers(SRC).flatMap(f => [...fs.readFileSync(f, "utf8").matchAll(/<Pression\b[^>]*?\setat=\{\{([^}]*)\}\}/g)].map(m => m[1]));
  for (const e of appels) assert.deepEqual([...e.matchAll(/(\w+)\s*:/g)].map(m => m[1]), ["checked"], `Pression reçoit un état autre que checked : ${e}`);
});

test("a11y web — la garde attrape bien les cas qu'elle prétend garder", () => {
  assert.deepEqual(manques(`<Pressable accessibilityRole="button" accessibilityState={{ expanded: o }}>`), ["1: expanded (rôle button) sans jumeau ARIA"]);
  assert.deepEqual(manques(`<Pressable accessibilityRole="button" accessibilityState={{ selected: o }} aria-selected={o}>`), ["1: selected (rôle button) sans jumeau ARIA"]);
  assert.deepEqual(manques(`<Pressable accessibilityRole="tab" accessibilityState={{ selected: o }} aria-pressed={o}>`), ["1: selected (rôle tab) sans jumeau ARIA"]);
  assert.deepEqual(manques(`<View accessibilityRole="button" accessibilityState={{ disabled: true }} disabled>`), ["1: disabled (rôle button) sans jumeau ARIA"]);
  assert.deepEqual(manques(`<Pressable accessibilityRole="button" disabled={d} accessibilityState={{ disabled: d }}>`), []);
  assert.deepEqual(manques(`<Pressable accessibilityRole="radio" accessibilityState={{ selected: o }} aria-checked={o}>`), []);
});
