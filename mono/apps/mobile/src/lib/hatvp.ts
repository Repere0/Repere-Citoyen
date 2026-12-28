/* 28/12/2026 (ADR 0047) : ce que la fiche d'un élu peut dire de sa page HATVP. Quatre cas, jamais « déclaré » ni « non déclaré ». */
export type MandatHatvp = "deputes" | "senateurs";
export type FichierHatvp = { v: number; genere_le: string; source: { producteur: string; licence: string; url: string; maj: string }; deputes?: Record<string, string>; senateurs?: Record<string, string> };
export type EtatHatvp = { etat: "page"; page: string } | { etat: "absent"; maj: string } | { etat: "indisponible" } | { etat: "autre" };

export const RECHERCHE_HATVP = "https://www.hatvp.fr/consulter-les-declarations/";
export const adresseHatvpDe = (page: string) => `https://www.hatvp.fr/fiche-nominative/?declarant=${encodeURIComponent(page)}`;
export function etatHatvp(f: FichierHatvp | null, mandat: MandatHatvp | null, id?: string | null): EtatHatvp {
  if (!mandat) return { etat: "autre" };
  const pages = f?.[mandat];
  /* Un parlementaire que Repère n'a pas su identifier n'est pas « non trouvé » : on ne l'a pas cherché. */
  if (!pages || !f?.source?.maj || !id) return { etat: "indisponible" };
  if (!Object.hasOwn(pages, id)) return { etat: "absent", maj: f.source.maj };
  /* "" : la liste porte ce nom ou cet identifiant, mais le rapprochement n'est pas sûr. */
  return pages[id] ? { etat: "page", page: pages[id] } : { etat: "indisponible" };
}
