import { correspondFlou, motsCible } from "./recherche.js";

export type TypeRecherche = "commune" | "elu" | "vote";
export type DocumentRecherche = {
  id?: string | number;
  type?: TypeRecherche;
  insee?: string;
  comptes?: Readonly<Record<string, readonly unknown[]>>;
  n?: string | number;
  nom?: string;
  commune?: string;
  communes?: readonly (string | { nom?: string; commune?: string })[];
  titre?: string;
  intitule?: string;
  t?: string;
  description?: string;
  resume?: string;
  groupe?: string | { nom?: string; abrege?: string };
  groupes?: readonly (string | { nom?: string; abrege?: string })[];
  mandat?: string;
  fonction?: string;
};
export type ResultatRecherche = {
  type: TypeRecherche;
  id: string;
  titre: string;
  score: number;
};
export type IndexRecherche = {
  documents: ReadonlyMap<string, DocumentIndexe>;
  inverse: ReadonlyMap<string, ReadonlySet<string>>;
  vocabulaire: readonly string[];
};
type DocumentIndexe = {
  resultat: ResultatRecherche;
  titre: string[];
  texte: string[];
};

const alias: Record<TypeRecherche, readonly string[]> = {
  commune: ["commune", "budget", "budgets", "finance", "finances"],
  elu: ["elu", "elus", "maire"],
  vote: ["vote", "votes", "scrutin", "scrutins"],
};
const cleDocument = (type: TypeRecherche, id: string) => `${type}:${id}`;
const tokens = (valeur: unknown): string[] => typeof valeur === "string" ? motsCible(valeur) : [];
const nomsDeCommunes = (valeur: DocumentRecherche["communes"]): string[] =>
  (valeur || []).flatMap(x => typeof x === "string" ? [x] : [x.nom || x.commune || ""]);

function typeDocument(d: DocumentRecherche): TypeRecherche | null {
  if (d.type) return d.type;
  if (Array.isArray(d.groupes) || d.n !== undefined || d.intitule || d.t) return "vote";
  if (d.insee || d.comptes) return "commune";
  if (d.mandat || d.fonction) return "elu";
  return null;
}
function titreDocument(d: DocumentRecherche): string {
  return d.titre || d.intitule || d.nom || d.commune || d.t || "";
}
function etiquettesGroupes(d: DocumentRecherche): string[] {
  const une = d.groupe ? [d.groupe] : [];
  const plusieurs = d.groupes || [];
  return [...une, ...plusieurs].flatMap(g => typeof g === "string" ? [g] : [g.nom || "", g.abrege || ""]);
}

/** Normalise accents et casse, puis réduit la ponctuation et les espaces à des mots séparés. */
export function normaliserTexte(texte: string): string {
  return motsCible(String(texte ?? "")).join(" ");
}

/** Construit un index inversé à partir de fiches publiques déjà chargées.
 * Seuls les champs explicitement prévus sont indexés; coordonnées, emails, photos et identifiants personnels sont ignorés.
 * Les mentions de commune sont indexées pour retrouver aussi les élus et scrutins qui la citent. */
export function creerIndex(donnees: readonly DocumentRecherche[]): IndexRecherche {
  const documents = new Map<string, DocumentIndexe>();
  const inverse = new Map<string, Set<string>>();
  for (const d of donnees) {
    if (!d || typeof d !== "object") continue;
    const type = typeDocument(d);
    const id = String(d.id ?? d.insee ?? d.n ?? "");
    const titre = titreDocument(d);
    if (!type || !id || !titre) continue;
    const titreTokens = tokens(titre);
    const texteTokens = [
      ...tokens(d.description), ...tokens(d.resume), ...tokens(d.commune),
      ...nomsDeCommunes(d.communes).flatMap(tokens),
      ...tokens(d.fonction), ...tokens(d.mandat),
      ...etiquettesGroupes(d).flatMap(tokens),
      ...alias[type],
    ];
    const cle = cleDocument(type, id);
    documents.set(cle, { resultat: { type, id, titre, score: 0 }, titre: titreTokens, texte: texteTokens });
    for (const token of new Set([...titreTokens, ...texteTokens])) {
      const fiches = inverse.get(token) || new Set<string>();
      fiches.add(cle);
      inverse.set(token, fiches);
    }
  }
  return { documents, inverse, vocabulaire: [...inverse.keys()] };
}

function correspondances(q: string, index: IndexRecherche): { token: string; poids: number }[] {
  const out: { token: string; poids: number }[] = [];
  for (const token of index.vocabulaire) {
    if (token === q) out.push({ token, poids: 1 });
    else if (token.startsWith(q)) out.push({ token, poids: 0.8 });
    else if (correspondFlou([q], [token])) out.push({ token, poids: 0.6 });
  }
  return out;
}

/** Recherche les mots dans le titre, le résumé et les mentions publiques; score de pertinence, sans tri politique. */
export function rechercher(requete: string, index: IndexRecherche): ResultatRecherche[] {
  const q = motsCible(requete);
  if (!q.length) return [];
  const poidsParDocument = new Map<string, { score: number; total: number }>();
  for (const mot of q) {
    const matches = correspondances(mot, index);
    const poidsParFiche = new Map<string, number>();
    for (const match of matches) {
      for (const cle of index.inverse.get(match.token) || []) {
        const d = index.documents.get(cle);
        if (!d) continue;
        const poidsChamp = d.titre.includes(match.token) ? 1 : 0.8;
        poidsParFiche.set(cle, Math.max(poidsParFiche.get(cle) || 0, match.poids * poidsChamp));
      }
    }
    for (const [cle, poids] of poidsParFiche) {
      const actuel = poidsParDocument.get(cle) || { score: 0, total: 0 };
      actuel.score += poids;
      actuel.total++;
      poidsParDocument.set(cle, actuel);
    }
  }
  return [...poidsParDocument].map(([cle, note]) => {
    const d = index.documents.get(cle)!;
    return { ...d.resultat, score: Number((note.score / q.length).toFixed(3)) };
  }).sort((a, b) => b.score - a.score || a.titre.localeCompare(b.titre, "fr") || a.id.localeCompare(b.id));
}
