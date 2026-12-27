/* LA FICHE D'UN DÉPUTÉ, DEPUIS N'IMPORTE QUELLE LISTE. Sorti de app/groupe.tsx le 24/12/2026 : la page d'un scrutin ouvre la
   même fiche, par la même règle. */
import { fonctionDepute } from "@repere/core";
import { useEffect, useState } from "react";
import { chargerDeputes } from "./donnees";

/* OU VA UNE LIGNE. Avec une commune choisie : /elu, qui ajoute les votes lus dans le paquet de la
   commune. Sans commune : /annuaire-fiche, qui n'en depend pas. Jamais l'ecran qui dirait seulement
   « Aucune commune n'est choisie » : ce n'est pas une reponse a « qui est ce depute ». */
/* ref d'acteur -> « Députée » ou « Député », rempli par useDepartementParRef, que les deux listes appellent. */
const FONCTIONS: Record<string, string> = {};
export function ouvrirDepute(m: { ref: string; nom: string; fonction?: string }, dep: string | undefined, fichier: { source: { producteur: string; licence: string; url?: string }; genere_le: string }, avecCommune: boolean) {
  if (avecCommune) {
    return { pathname: "/elu" as const, params: { nom: m.nom, echelon: "france", niveau: "Assemblée nationale", role: m.fonction ?? FONCTIONS[m.ref] ?? "Député(e)", institution: "Assemblée nationale" } };
  }
  return {
    pathname: "/annuaire-fiche" as const,
    params: {
      id: m.ref, nom: m.nom, fonction: m.fonction ?? FONCTIONS[m.ref] ?? "Député(e)", lieu: "Assemblée nationale", depuis: "",
      ref: m.ref, dep: dep || "",
      producteur: fichier.source.producteur, licence: fichier.source.licence, url: fichier.source.url || "", maj: fichier.genere_le,
    },
  };
}

/* ref d'acteur -> code de departement, depuis deputes.json (un seul fichier national). Sert a trouver
   le bon fichier de photos ; sans entree, pas de photo, et des initiales. */
export function useDepartementParRef(): Record<string, string> {
  const [t, setT] = useState<Record<string, string>>({});
  useEffect(() => {
    let vivant = true;
    chargerDeputes().then(r => {
      const table = (r.donnees as { deputes?: Record<string, { acteurRef?: string; fonction?: string }> } | null)?.deputes || {};
      const out: Record<string, string> = {};
      for (const [cle, d] of Object.entries(table)) if (d && d.acteurRef) { out[d.acteurRef] = String(cle).split("-")[0]; FONCTIONS[d.acteurRef] = fonctionDepute(d); }
      if (vivant) setT(out);
    }).catch(() => {});
    return () => { vivant = false; };
  }, []);
  return t;
}
