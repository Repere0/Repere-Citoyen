/** Signatures typées des fonctions partagées de recherche déjà implémentées dans recherche.js. */
export function mots(t: string): string[];
export function motsCible(t: string): string[];
export function motsRecherche(t: string): string[];
export function correspondFlou(cherches: readonly string[], cible: readonly string[]): boolean;
