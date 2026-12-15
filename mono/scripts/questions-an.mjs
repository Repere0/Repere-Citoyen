/* QUESTIONS DE L'ASSEMBLÉE NATIONALE — la lecture d'une question, une seule fois (09/12/2026).
 * Sert aux Questions au Gouvernement (scrutins-details.mjs qag) et aux questions écrites (collecte-questions-ecrites.mjs) :
 * les deux archives ont le même schéma (« question », référentiel de l'Assemblée). Champs absents : null, jamais
 * une chaîne vide ni une valeur reconstruite (invariant 5). */
import fs from "node:fs";
import path from "node:path";

const liste = x => (x == null ? [] : Array.isArray(x) ? x : [x]);

export function texteAN(x) {
  if (typeof x === "string") return x.trim();
  if (!x || typeof x !== "object") return "";
  if (typeof x.texte === "string") return x.texte.trim();
  if (typeof x.texteQuestion === "string") return x.texteQuestion.trim();
  if (typeof x.texteReponse === "string") return x.texteReponse.trim();
  if (x.texteQuestion) return texteAN(x.texteQuestion);
  if (x.texteReponse) return texteAN(x.texteReponse);
  return "";
}

/* La date d'une question : celle de sa publication au Journal officiel quand la source la donne (questions écrites),
   sinon celle de la clôture ou de la réponse (Questions au Gouvernement, publiées le jour de la séance). */
export function dateQuestion(q) {
  const publiee = liste(q.textesQuestion?.texteQuestion)[0]?.infoJO?.dateJO;
  const repondue = liste(q.textesReponse?.texteReponse)[0]?.infoJO?.dateJO;
  const close = q.cloture && typeof q.cloture === "object" ? q.cloture.dateCloture : null;
  return String(publiee || close || repondue || "").slice(0, 10);
}

export function lireQuestion(d, noms) {
  const auteur = d.auteur || {};
  const ref = liste(auteur.identite?.acteurRef)[0] || null;
  const rep = liste(d.textesReponse?.texteReponse)[0] || null;
  const analyse = liste(d.indexationAN?.analyses?.analyse)[0];
  return {
    uid: String(d.uid),
    n: String(d.identifiant.numero),
    d: dateQuestion(d),
    auteur: { ref, nom: ref ? (noms.get(ref) || null) : null },
    groupe: { nom: auteur.groupe?.developpe || auteur.groupe?.abrege || "Non inscrit", abrege: auteur.groupe?.abrege || null },
    ministere: d.minInt?.developpe || d.minInt?.abrege || null,
    ministereCourt: d.minInt?.abrege || d.minInt?.developpe || null,
    rubrique: typeof d.indexationAN?.rubrique === "string" && d.indexationAN.rubrique.trim() ? d.indexationAN.rubrique.trim() : null,
    analyse: typeof analyse === "string" && analyse.trim() ? analyse.trim() : null,
    question: texteAN(d.textesQuestion) || null,
    reponse: texteAN(d.textesReponse) || null,
    reponsePublieeLe: rep?.infoJO?.dateJO || null,
    url: "https://www.assemblee-nationale.fr/dyn/17/questions/" + String(d.uid),
  };
}

/* Itératif (15/12/2026) : l'archive des amendements compte 159 838 fichiers ; push(...sous-liste) dépassait la pile. */
export function fichiersJson(dossier) {
  if (!fs.existsSync(dossier)) return [];
  const res = [], aVoir = [dossier];
  while (aVoir.length) {
    const d = aVoir.pop();
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) aVoir.push(p); else if (e.name.endsWith(".json")) res.push(p);
    }
  }
  return res.sort();
}

export function lireActeursAN(dossier) {
  const noms = new Map();
  for (const f of fichiersJson(dossier)) {
    try {
      const a = JSON.parse(fs.readFileSync(f, "utf8")).acteur;
      const ref = typeof a.uid === "string" ? a.uid : a.uid?.["#text"];
      const i = a.etatCivil?.ident || {};
      const nom = [i.prenom, i.nom].filter(Boolean).join(" ").trim();
      if (ref && nom) noms.set(ref, nom);
    } catch {}
  }
  return noms;
}

export function lireQuestions(dossier, noms) {
  const res = [];
  for (const f of fichiersJson(dossier)) {
    let d;
    try { d = JSON.parse(fs.readFileSync(f, "utf8")).question; } catch { continue; }
    if (!d || !d.uid || !d.identifiant) continue;
    res.push(lireQuestion(d, noms));
  }
  return res.sort((a, b) => a.d.localeCompare(b.d) || Number(a.n) - Number(b.n));
}
