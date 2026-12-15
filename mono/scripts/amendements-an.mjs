/* AMENDEMENTS DE L'ASSEMBLÉE NATIONALE — la lecture d'un amendement, une seule fois (porteur, 15/12/2026).
 * Schéma « amendement » du référentiel de l'Assemblée (relu le 15/12/2026 sur assemblee-nationale.fr/dyn/opendata).
 * Champ absent (xsi:nil, chaîne vide) : null, jamais une chaîne vide ni une valeur reconstruite (invariant 5).
 * Rien ici n'agrège le sort des amendements : chacun garde le sien, écrit (invariants 3 et 6). */
import fs from "node:fs";
import { fichiersJson } from "./questions-an.mjs";

const liste = x => (x == null ? [] : Array.isArray(x) ? x : [x]);
/* Une valeur publiée : une chaîne non vide ; l'objet { "@xsi:nil": "true" } et "" valent null. */
const val = x => (typeof x === "string" && x.trim() ? x.trim() : typeof x === "number" ? String(x) : null);

const ENTITES = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", rsquo: "'", lsquo: "'", laquo: "«", raquo: "»", hellip: "…", ndash: "–", mdash: "—", oelig: "œ" };
export function sansHtml(h) {
  const t = val(h);
  if (!t) return null;
  const s = t.replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/gi, (m, e) => ENTITES[e.toLowerCase()] ?? m)
    .replace(/\s+/g, " ").trim();
  return s || null;
}

/* Le numéro du texte, tel que les pages de l'Assemblée l'écrivent : PRJLANR5L17B2247 → 2247, PIONANR5L17B1906A → 1906A. */
export function numeroTexte(ref) {
  const m = /B(\d+[A-Z]*)$/.exec(val(ref) || "");
  return m ? m[1] : null;
}

const OBJET_MAX = 280;

export function lireAmendement(a, noms) {
  const id = a.identification || {};
  const auteur = a.signataires?.auteur || {};
  const ref = val(auteur.acteurRef);
  const texte = numeroTexte(a.texteLegislatifRef);
  const organe = val(id.prefixeOrganeExamen);
  const n = val(id.numeroLong);
  const expose = sansHtml(a.corps?.contenuAuteur?.exposeSommaire);
  const cosig = a.signataires?.cosignataires;
  return {
    uid: String(a.uid),
    n,
    d: (val(a.cycleDeVie?.dateDepot) || "").slice(0, 10) || null,
    texte,
    article: val(a.pointeurFragmentTexte?.division?.articleDesignationCourte),
    auteur: { ref, nom: ref ? (noms.get(ref) || null) : null, type: val(auteur.typeAuteur) },
    cosignataires: cosig && typeof cosig === "object" ? liste(cosig.acteurRef).filter(r => val(r)).length : 0,
    sort: val(a.cycleDeVie?.sort),
    objet: expose && expose.length > OBJET_MAX ? expose.slice(0, OBJET_MAX - 1).replace(/\s+\S*$/, "") + "…" : expose,
    url: texte && organe && n ? `https://www.assemblee-nationale.fr/dyn/17/amendements/${texte}/${organe}/${n}` : null,
  };
}

/* Tous les amendements lisibles d'une archive dépilée ; un fichier illisible est écarté et compté. */
export function lireAmendements(dossier, noms) {
  const res = []; let illisibles = 0;
  for (const f of fichiersJson(dossier)) {
    let a;
    try { a = JSON.parse(fs.readFileSync(f, "utf8")).amendement; } catch { illisibles++; continue; }
    if (!a || !a.uid) { illisibles++; continue; }
    res.push(lireAmendement(a, noms));
  }
  return { amendements: res, illisibles };
}
