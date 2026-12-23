/* LA LISTE DES SÉNATEURS, SANS SON PANNEAU (23/12/2026). Lue par la fiche d'un sénateur et par l'écran du Parlement. Tant qu'elle
   vivait dans ui/senat.tsx, la fiche entraînait les deux hémicycles dans le code chargé par TOUS les écrans. */
import { chargerSenateurs } from "./donnees";

export type Senateur = { id: string; nom: string; prenom: string; groupe: string; civilite?: string; siege?: number; groupeLibelle?: string; commission?: string; fiche?: string };
export type GroupeSenat = { sigle: string; sieges: number; libelle?: string };
export type FichierSenat = { source: { producteur: string; licence: string; url?: string }; genere_le: string; groupes: GroupeSenat[]; senateurs: Senateur[] };

export async function lireSenateurs(): Promise<FichierSenat | null> {
  try {
    const r = await chargerSenateurs();
    const d = r.donnees as Partial<FichierSenat> | null;
    if (!d || !d.source || !d.source.producteur || !d.source.licence || !d.genere_le || !Array.isArray(d.senateurs) || !d.senateurs.length) return null;
    return d as FichierSenat;
  } catch {
    return null;
  }
}
