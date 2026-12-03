/* Exports tabulaires et citations depuis des donnees deja chargees par l'application.
 * Aucun acces au DOM, au reseau ou au stockage. */
import { dateFr } from "./format.js";

const libellesBudget = ["Recettes", "Dépenses", "Encours de dette", "Investissements", "Salaires", "Impôts et taxes"];
const colonnesSource = source => ({
  source_producteur: source?.producteur_affiche || source?.producteur || "",
  source_licence: source?.licence || "",
  source_mise_a_jour: source?.releve_le || source?.maj || "",
  source_url: source?.url || "",
});
const estObjet = v => v !== null && typeof v === "object" && !Array.isArray(v);

function valeurCellule(v) {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v) || estObjet(v)) return JSON.stringify(v);
  return String(v);
}

/** Convertit des objets en CSV RFC 4180 (UTF-8, virgule, CRLF), sans perdre les accents. */
export function genererCSV(lignes, { colonnes, separateur = "," } = {}) {
  if (!Array.isArray(lignes)) throw new TypeError("Les lignes CSV doivent être un tableau.");
  if (typeof separateur !== "string" || separateur.length !== 1 || /["\r\n]/.test(separateur)) {
    throw new TypeError("Le séparateur CSV doit être un caractère valide.");
  }
  const entetes = colonnes || [...new Set(lignes.flatMap(l => estObjet(l) ? Object.keys(l) : []))];
  if (!Array.isArray(entetes) || entetes.some(c => typeof c !== "string")) {
    throw new TypeError("Les colonnes CSV doivent être des chaînes.");
  }
  const cellule = v => {
    const texte = valeurCellule(v).replace(/\\r\\n|\\r|\\n/g, "\\r\\n");
    return texte.includes(separateur) || /["\r\n]/.test(texte)
      ? '"' + texte.replace(/"/g, '""') + '"'
      : texte;
  };
  return [entetes, ...lignes.map(l => entetes.map(c => estObjet(l) ? l[c] : ""))]
    .map(l => l.map(cellule).join(separateur)).join("\r\n");
}

/** Sérialise en JSON lisible, en préservant les caractères français. */
export function genererJSON(donnees, { indentation = 2 } = {}) {
  const resultat = JSON.stringify(donnees, null, indentation);
  if (resultat === undefined) throw new TypeError("Les données ne peuvent pas être sérialisées en JSON.");
  return resultat;
}

/** Exporte les exercices comptables déjà validés et chargés pour une commune.
 * Chaque compte est [population, montant0, €/habitant0, ...] selon comptes.js.
 * Les six libellés suivent la règle commune des comptes; une source reste à joindre par l'interface. */
export function exporterBudgets(commune, { agregats = libellesBudget } = {}) {
  if (!commune || !estObjet(commune.comptes)) return [];
  if (!Array.isArray(agregats)) throw new TypeError("Les agrégats budgétaires doivent être un tableau.");
  const lignes = [];
  for (const exercice of Object.keys(commune.comptes).filter(a => /^\d{4}$/.test(a)).sort()) {
    const compte = commune.comptes[exercice];
    if (!Array.isArray(compte)) continue;
    agregats.forEach((agregat, i) => {
      const montant = compte[1 + i * 2], parHabitant = compte[2 + i * 2];
      if (typeof montant !== "number" && typeof parHabitant !== "number") return;
      lignes.push({
        commune: commune.nom || commune.commune || "",
        code_insee: commune.insee || commune.code_insee || "",
        exercice,
        population: typeof compte[0] === "number" ? compte[0] : "",
        nature: typeof agregat === "string" ? agregat : agregat?.libelle || "",
        montant_euros: typeof montant === "number" ? montant : "",
        montant_par_habitant_euros: typeof parHabitant === "number" ? parHabitant : "",
        ...colonnesSource(commune.source),
      });
    });
  }
  return lignes;
}

/** Exporte l'historique fourni pour un groupe, à partir de paquets de scrutins déjà chargés.
 * Les entrées absentes ne sont pas transformées en zéro. */
export function exporterVotes(groupe, scrutins = []) {
  const nomGroupe = typeof groupe === "string" ? groupe : groupe?.nom;
  const paquet = scrutins;
  const liste = Array.isArray(paquet) ? paquet : paquet?.scrutins;
  const source = colonnesSource(paquet?.source);
  if (!nomGroupe || !Array.isArray(liste)) return [];
  return liste.flatMap(scrutin => {
    const g = (scrutin?.groupes || []).find(x => x && (x.nom === nomGroupe || x.ref === groupe?.ref));
    if (!g) return [];
    return [{
      groupe: g.nom || nomGroupe,
      numero_scrutin: scrutin.n || "",
      date: scrutin.d || "",
      intitule: scrutin.t || "",
      resultat: scrutin.s || "",
      pour: g.pour ?? "",
      contre: g.contre ?? "",
      abstentions: g.abstentions ?? "",
      source: scrutin.url || scrutin.u || source.source_url,
      ...source,
    }];
  });
}

/** Exporte les élus portés par un objet commune ou une liste de fiches déjà chargée.
 * N'inclut que les champs présents, sans ajouter de présence/absence. */
export function exporterElus(commune) {
  const liste = Array.isArray(commune) ? commune : commune?.elus;
  if (!Array.isArray(liste)) return [];
  return liste.map(elu => ({
    commune: elu?.commune || commune?.nom || "",
    nom: elu?.nom || "",
    prenom: elu?.prenom || "",
    fonction: elu?.fonction || elu?.mandat || "",
    groupe: elu?.groupe || elu?.groupePolitique?.nom || "",
    source: elu?.source?.url || elu?.url || commune?.source?.url || "",
    ...colonnesSource(elu?.source || commune?.source),
  }));
}

/** Construit une citation vérifiable. L'appelant fournit la source et la date réelle de consultation. */
export function genererCitation(donnee, type = "budget") {
  if (!estObjet(donnee)) throw new TypeError("La donnée de citation est requise.");
  const source = donnee.source;
  const producteur = typeof source === "string" ? source : source?.producteur_affiche || source?.producteur;
  const consulteLe = donnee.consulteLe || donnee.consulte_le;
  if (!producteur || !consulteLe || !/^\d{4}-\d{2}-\d{2}$/.test(String(consulteLe))) {
    throw new TypeError("La source et la date réelle de consultation sont requises.");
  }
  const date = dateFr(consulteLe);
  if (type === "budget") {
    const commune = donnee.commune;
    const annee = donnee.annee || donnee.exercice;
    const valeur = donnee.montantParHabitant ?? donnee.montant_par_habitant;
    if (!commune || !Number.isFinite(Number(valeur)) || !annee) throw new TypeError("La commune, l'année et le montant par habitant sont requis.");
    const montant = new Intl.NumberFormat("fr-FR").format(Number(valeur));
    return `Selon les données de Repère, la commune de ${commune} a dépensé ${montant} € par habitant en ${annee} (Source : ${producteur}, consulté le ${date}).`;
  }
  if (type === "vote") {
    const intitule = donnee.intitule;
    const resultat = donnee.resultat;
    if (!intitule || !resultat) throw new TypeError("L'intitulé et le résultat publié du scrutin sont requis.");
    return `Selon les données de Repère, le scrutin « ${intitule} » a été enregistré comme « ${resultat} » (Source : ${producteur}, consulté le ${date}).`;
  }
  if (type === "elu") {
    const nom = [donnee.prenom, donnee.nom].filter(Boolean).join(" ");
    const fonction = donnee.fonction;
    if (!nom || !fonction) throw new TypeError("Le nom et le mandat publié sont requis.");
    return `Selon les données de Repère, ${nom} exerce le mandat de ${fonction} (Source : ${producteur}, consulté le ${date}).`;
  }
  throw new TypeError(`Type de citation inconnu : ${type}`);
}
