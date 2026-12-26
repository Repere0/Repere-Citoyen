/* LIRE UN CLASSEUR EXCEL (.xlsx) SANS DÉPENDANCE (26/12/2026). Un .xlsx est un zip de fichiers XML : le texte partagé, puis une feuille par fichier.
 * Rend, pour chaque feuille, ses lignes en tableaux de textes ou de nombres. Ni formule, ni style, ni lien : seulement les valeurs publiées. */
import { inflateRawSync } from "node:zlib";

const MAX = 20 * 1024 * 1024; /* une entrée décompressée : les vrais fichiers font moins de 100 Ko ; au-delà, on refuse. */

function entrees(b) {
  let fin = b.length - 22;
  while (fin >= 0 && b.readUInt32LE(fin) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error("ce n'est pas un classeur .xlsx");
  const res = new Map();
  for (let i = 0, p = b.readUInt32LE(fin + 16); i < b.readUInt16LE(fin + 10); i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error("classeur .xlsx abîmé");
    const n = b.readUInt16LE(p + 28), nom = b.toString("utf8", p + 46, p + 46 + n);
    res.set(nom, { methode: b.readUInt16LE(p + 10), taille: b.readUInt32LE(p + 20), debut: b.readUInt32LE(p + 42) });
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return res;
}
function contenu(b, e) {
  const d = e.debut + 30 + b.readUInt16LE(e.debut + 26) + b.readUInt16LE(e.debut + 28), brut = b.subarray(d, d + e.taille);
  return (e.methode === 8 ? inflateRawSync(brut, { maxOutputLength: MAX }) : brut).toString("utf8");
}
const ENTITES = { lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" };
const clair = s => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(lt|gt|quot|apos|amp));/gi, (_, h, n, m) => (m ? ENTITES[m.toLowerCase()] : String.fromCodePoint(h ? parseInt(h, 16) : +n)));
/* Un texte peut être coupé en morceaux (mise en forme) ; <rPh> porte une prononciation, pas le texte. */
const texteDe = x => [...x.replace(/<rPh[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => clair(m[1])).join("");
const colonne = ref => [...ref.replace(/\d+$/, "")].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

export function lireClasseur(octets) {
  const b = Buffer.from(octets), z = entrees(b);
  const mots = z.has("xl/sharedStrings.xml") ? [...contenu(b, z.get("xl/sharedStrings.xml")).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => texteDe(m[1])) : [];
  return [...z.keys()].filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort().map(n =>
    [...contenu(b, z.get(n)).matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)].map(r => {
      const ligne = [];
      for (const [, attributs, corps] of (r[1] || "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = /\br="([A-Z]+\d+)"/.exec(attributs)?.[1], type = /\bt="(\w+)"/.exec(attributs)?.[1], v = /<v>([\s\S]*?)<\/v>/.exec(corps || "")?.[1];
        const valeur = type === "s" ? mots[+v] : type === "inlineStr" ? texteDe(corps || "") : v === undefined || type === "e" ? undefined : type === "str" ? clair(v) : Number(v);
        if (ref && valeur !== undefined) ligne[colonne(ref)] = valeur;
      }
      return ligne;
    }).filter(l => l.length));
}

/* Un jour d'Excel (nombre de jours depuis le 30/12/1899) en AAAA-MM-JJ. */
export const jourExcel = n => new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 864e5).toISOString().slice(0, 10);

/* Les lignes d'une feuille, RÉDUITES aux colonnes demandées : { delib_id: "n° délibération", … }. Toute autre colonne (« Elus présents » à
   Rambouillet) est laissée dans le fichier d'origine : elle n'entre jamais dans la collecte (invariant 8). */
const cle = s => String(s ?? "").replace(/\s+/g, " ").trim().toLowerCase();
export function lignesDuClasseur(octets, colonnes, fixe = {}) {
  const res = [];
  for (const [entete, ...lignes] of lireClasseur(octets).filter(f => f.length)) {
    const noms = Array.from(entete, cle), places = Object.entries(colonnes).map(([k, v]) => [k, noms.indexOf(cle(v))]);
    if (places.some(([, i]) => i < 0)) continue;
    for (const l of lignes) res.push({ ...fixe, ...Object.fromEntries(places.map(([k, i]) => [k, k === "delib_date" && typeof l[i] === "number" ? jourExcel(l[i]) : l[i] ?? ""])) });
  }
  return res;
}
