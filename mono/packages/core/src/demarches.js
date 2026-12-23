/* LES DÉMARCHES DE L'ÉTAT (22/12/2026) : recherche et public visé, d'après « Vos démarches essentielles » (DINUM).
   Aucune note ni volume : Repère ne classe pas les services (invariant 3). */
import { correspond, motsCible, motsRecherche } from "./recherche.js";

/* « Autres » est rangé avec les professionnels et associations : ce n'est pas un particulier. */
const vise = (d, pour) => !pour || pour === "tous" || (d.usagers || []).some(u => (u === "Particulier") === (pour === "particulier"));

/** @param {any[] | null | undefined} liste @param {{ saisie?: string, pour?: string }} choix @returns {any[]} */
export function filtrerDemarches(liste, { saisie = "", pour = "tous" } = {}) {
  const m = motsRecherche(saisie);
  return (Array.isArray(liste) ? liste : []).filter(d => vise(d, pour) && (!m.length || correspond(m, motsCible(`${d.nom} ${d.domaine}`))));
}

const STATUTS = { "Oui": "En ligne", "Partiel": "En partie en ligne", "En cours de déploiement local": "En ligne selon les territoires", "Non": "Pas encore en ligne" };
/** @param {string} statut @returns {string | null} */
export function statutDemarche(statut) { return Object.hasOwn(STATUTS, statut) ? STATUTS[statut] : null; }
