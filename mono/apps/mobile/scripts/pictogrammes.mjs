// LES PICTOGRAMMES GARDÉS SUR LE WEB : une seule règle, lue par la police (polices-web.mjs) et par la table des noms
// (metro.config.js, qui charge ce fichier de façon synchrone : aucune dépendance asynchrone ici).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");

export function fichiers(dossier, filtre) {
  const out = [];
  for (const n of readdirSync(dossier)) {
    const p = join(dossier, n);
    const st = statSync(p);
    if (st.isDirectory()) out.push(...fichiers(p, filtre));
    else if (filtre(p)) out.push(p);
  }
  return out;
}

/* Les noms d'Ionicons cités dans le code : toute chaîne littérale qui est un nom de la table, plus ses variantes
   (« newspaper » écrit seul sert aussi à `${nom}-outline`). Trop large ne coûte que quelques octets ; trop étroit
   donnerait un carré vide : la garde `nomsManquants` le vérifie sur le code. */
export function nomsIonicons(sources, table) {
  const noms = new Set();
  for (const src of sources) {
    for (const m of src.matchAll(/["'`]([a-z0-9-]+)["'`$]/g)) {
      const base = m[1].replace(/-(outline|sharp)$/, "");
      for (const v of [base, `${base}-outline`, `${base}-sharp`]) if (v in table) noms.add(v);
    }
  }
  return [...noms].sort();
}

export function sourcesApp() {
  return fichiers(join(APP, "src"), p => /\.(tsx?|jsx?)$/.test(p)).map(p => readFileSync(p, "utf8"));
}

export function tableIonicons() {
  return JSON.parse(readFileSync(join(APP, "node_modules", "@expo", "vector-icons", "build", "vendor", "react-native-vector-icons", "glyphmaps", "Ionicons.json"), "utf8"));
}
