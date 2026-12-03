import { dateFr } from "./format.js";

export type ProvenanceExport = {
  producteur_affiche?: string;
  producteur?: string;
  licence?: string;
  url?: string;
  releve_le?: string;
};
type LigneCSV = Readonly<Record<string, string | number | null | undefined>>;
type CommuneFinanciere = {
  id?: string;
  insee?: string;
  code_insee?: string;
  nom: string;
  comptes: Readonly<Record<string, readonly (number | null)[]>>;
  source?: ProvenanceExport;
};
type GroupeVote = {
  ref?: string;
  nom: string;
  pour?: number | null;
  contre?: number | null;
  abstentions?: number | null;
};
type ScrutinExport = {
  id?: string;
  n?: string | number;
  d?: string;
  t?: string;
  s?: string;
  groupes: readonly GroupeVote[];
  source?: ProvenanceExport;
};

const LIBELLES_COMPTES = ["Recettes", "Dépenses", "Encours de dette", "Investissements", "Salaires", "Impôts et taxes"] as const;
const sourceColonnes = (source?: ProvenanceExport) => ({
  source: source?.producteur_affiche || source?.producteur || "",
  licence: source?.licence || "",
  releve_le: source?.releve_le || "",
  source_url: source?.url || "",
});
const cellule = (value: LigneCSV[string]): string => {
  const texte = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(texte) ? `"${texte.replace(/"/g, '""').replace(/\r\n|\r|\n/g, "\r\n")}"` : texte;
};

/** CSV UTF-8 pour tableurs (BOM, virgule et CRLF); seules les colonnes demandées sortent. */
export function convertirEnCSV(donnees: readonly LigneCSV[], colonnes: readonly string[]): string {
  if (!Array.isArray(donnees) || !Array.isArray(colonnes) || colonnes.some(c => typeof c !== "string")) {
    throw new TypeError("Des lignes et des noms de colonnes sont requis.");
  }
  const entete = colonnes.map(cellule).join(",");
  const lignes = donnees.map(ligne => colonnes.map(c => cellule(ligne[c])).join(","));
  return "\uFEFF" + [entete, ...lignes].join("\r\n");
}

/** Exporte les exercices OFGL d'une commune; les données et leur provenance sont injectées par l'appelant. */
export function exporterFinances(communeId: string, communes: readonly CommuneFinanciere[]): string {
  const commune = communes.find(c => c.insee === communeId || c.code_insee === communeId || c.id === communeId);
  const colonnes = ["commune", "code_insee", "exercice", "population", "poste", "montant_euros",
    "montant_par_habitant_euros", "source", "licence", "releve_le", "source_url"] as const;
  if (!commune) return convertirEnCSV([], colonnes);
  const lignes: LigneCSV[] = [];
  for (const exercice of Object.keys(commune.comptes).filter(a => /^\d{4}$/.test(a)).sort()) {
    const compte = commune.comptes[exercice];
    LIBELLES_COMPTES.forEach((poste, i) => {
      const montant = compte[1 + i * 2];
      const parHabitant = compte[2 + i * 2];
      if (typeof montant !== "number" && typeof parHabitant !== "number") return;
      lignes.push({
        commune: commune.nom,
        code_insee: commune.insee || commune.code_insee || commune.id || "",
        exercice,
        population: typeof compte[0] === "number" ? compte[0] : "",
        poste,
        montant_euros: typeof montant === "number" ? montant : "",
        montant_par_habitant_euros: typeof parHabitant === "number" ? parHabitant : "",
        ...sourceColonnes(commune.source),
      });
    });
  }
  return convertirEnCSV(lignes, colonnes);
}

/** Exporte les totaux par groupe uniquement; les votes nominatifs et les données de personne sont exclus. */
export function exporterVotes(scrutinId: string, scrutins: readonly ScrutinExport[]): string {
  const colonnes = ["scrutin", "date", "intitule", "resultat", "groupe", "pour", "contre", "abstentions",
    "source", "licence", "releve_le", "source_url"] as const;
  const scrutin = scrutins.find(s => String(s.id ?? s.n ?? "") === scrutinId);
  if (!scrutin) return convertirEnCSV([], colonnes);
  const lignes = scrutin.groupes.map(groupe => ({
    scrutin: String(scrutin.n ?? scrutin.id ?? ""),
    date: scrutin.d || "",
    intitule: scrutin.t || "",
    resultat: scrutin.s || "",
    groupe: groupe.nom,
    pour: typeof groupe.pour === "number" ? groupe.pour : "",
    contre: typeof groupe.contre === "number" ? groupe.contre : "",
    abstentions: typeof groupe.abstentions === "number" ? groupe.abstentions : "",
    ...sourceColonnes(scrutin.source),
  }));
  return convertirEnCSV(lignes, colonnes);
}

export type CitationPresse = {
  commune: string;
  depenseParHabitant: number;
  annee: number;
  source: ProvenanceExport;
};

export function genererCitationPresse(donnee: CitationPresse): string {
  const producteur = donnee.source?.producteur_affiche || donnee.source?.producteur;
  const date = donnee.source?.releve_le;
  if (!donnee.commune || !Number.isFinite(donnee.depenseParHabitant) || !Number.isInteger(donnee.annee)
      || !producteur || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new TypeError("La commune, les comptes, leur source et la date du relevé sont requis.");
  }
  const montant = new Intl.NumberFormat("fr-FR").format(donnee.depenseParHabitant);
  return `Selon les données de Repère, la commune de ${donnee.commune} a dépensé ${montant} € par habitant en ${donnee.annee} (Source : ${producteur}, relevé du ${dateFr(date)}).`;
}
