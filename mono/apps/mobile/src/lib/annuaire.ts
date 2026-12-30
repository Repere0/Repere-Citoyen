/* L'ANNUAIRE DES ÉLUS PUBLIÉS — une seule lecture, partagée (V37, bloc 3, 31/10/2026).
 *
 * Même contenu que l'onglet « Élus » : les députés (data/deputes.json, France entière) et
 * l'exécutif de chaque région (data/elus-regions/, 14 régions). Sorti de l'onglet pour que la
 * recherche globale lise exactement la même liste, sans requête de plus : lib/donnees met
 * chaque fichier en mémoire pour la session. */
import { chargerComptesRegions, chargerDeputes, chargerElusRegion, chargerIndex, ETATS } from "./donnees";
import type { Fiche } from "../types/annuaire";
import { fonctionDepute, departementDeIndex, nomPropre } from "@repere/core";

/* Les 14 régions dont l'exécutif est publié : les fichiers de data/elus-regions/. */
export const REGIONS = ["01", "04", "11", "24", "27", "28", "32", "44", "52", "53", "75", "76", "84", "93"];

type Depute = { prenom: string; nom: string; dateDebut?: string; acteurRef?: string };
type Source = { producteur?: string; licence?: string; releve_le?: string; maj?: string; url?: string };
type Index = { departements: { code: string; nom?: string }[] };
type FichierDeputes = { source?: Source; deputes?: Record<string, Depute> };
/* 30/12/2026 : le Répertoire écrit « 9ème Vice-président » ; l'usage français est « 9e vice-président » (abréviation des ordinaux,
   minuscule après le rang). Seul le rang change, jamais la fonction ni le genre (rien n'est deviné). « 1er » reste « 1er ». */
export const ordinal = (f: string | undefined | null) => String(f ?? "").replace(/^(\d+)\s*(?:ème|eme|ième)\s+(\p{Lu})/u, (_, n: string, l: string) => `${n}e ${l.toLowerCase()}`)
  .replace(/^(1)\s*(?:er)\s+(\p{Lu})/u, (_, n: string, l: string) => `${n}er ${l.toLowerCase()}`);
type FichierRegion = { code: string; elus?: { nom: string; fonction: string; debut?: string }[]; source?: Source };

const rang = (circo: string) => (Number(circo) === 1 ? "1re" : `${Number(circo)}e`);

export function construire(
  deputes: FichierDeputes,
  index: Index | null,
  noms: Record<string, string>,
  regions: (FichierRegion | null)[],
): Fiche[] {
  const nomDep = (code: string) => {
    const d = departementDeIndex(index, code);
    return d && d.nom ? d.nom : "département " + code;
  };
  const sourceDeputes = deputes.source || {};
  const liste: Fiche[] = [];
  for (const [cle, d] of Object.entries(deputes.deputes || {})) {
    const [code, circo] = cle.split("-");
    liste.push({
      id: "dep-" + cle, nom: `${d.prenom} ${d.nom}`, fonction: fonctionDepute(d), lieu: `${nomDep(code)}, ${rang(circo)} circonscription`,
      depuis: d.dateDebut || "", producteur: sourceDeputes.producteur || "", licence: sourceDeputes.licence || "",
      maj: sourceDeputes.releve_le || "", url: sourceDeputes.url || "",
      /* 07/11/2026 : l'identifiant de l'Assemblée et le département du député, pour joindre
         son groupe (deputes-groupes.json) et sa photo (rangée par SON département). */
      ref: d.acteurRef || "", dep: code,
    });
  }
  for (const r of regions) {
    if (!r || !r.elus) continue;
    const src = r.source || {};
    r.elus.forEach((e, i) => liste.push({
      id: `reg-${r.code}-${i}`, nom: e.nom, fonction: ordinal(e.fonction) || "Conseiller(ère) régional(e)", lieu: `Région ${noms[r.code] || r.code}`,
      depuis: e.debut || "", producteur: src.producteur || "", licence: src.licence || "", maj: src.maj || "", url: src.url || "",
    }));
  }
  return liste.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
}

/* La liste des élus publiés, triée par nom. `etat` dit si le fichier des députés est arrivé ;
   sans lui, la liste est vide et l'écran écrit pourquoi (jamais une liste devinée). */
export async function chargerFiches(): Promise<{ etat: string; fiches: Fiche[] }> {
  const [dep, idx, comptes, ...regs] = await Promise.all([
    chargerDeputes(), chargerIndex(), chargerComptesRegions(),
    ...REGIONS.map(c => chargerElusRegion(c)),
  ]);
  const noms = ((comptes.donnees && (comptes.donnees as { noms_regions?: Record<string, string> }).noms_regions) || {}) as Record<string, string>;
  const reg = regs.map((r, i) => (r.donnees ? { code: REGIONS[i], ...(r.donnees as object) } : null));
  return {
    etat: dep.donnees ? ETATS.SERVI : dep.etat,
    fiches: dep.donnees ? construire(dep.donnees as FichierDeputes, (idx.donnees as Index) || null, noms, reg as (FichierRegion | null)[]) : [],
  };
}

/* LES SÉNATEURS DANS L'ANNUAIRE (brief de reprise du 22/12/2026, point D). Lus dans senateurs.json (collecte du Sénat,
   source et licence dans le fichier). La liste publiée ne porte pas le département : le lieu écrit est le groupe, et la
   fiche de Repère (/senateur) donne la circonscription. Rien n'est deviné : une entrée sans nom n'est pas reprise. */
export type SenateurPublie = { id: string; nom: string; prenom?: string; civilite?: string; groupe?: string; commission?: string };
export function ficheDuSenateur(x: SenateurPublie): Fiche | null {
  if (!x || !x.id || !x.nom) return null;
  return { id: `sen-${x.id}`, nom: [x.prenom, x.nom].filter(Boolean).join(" "), fonction: x.civilite === "Mme" ? "Sénatrice" : "Sénateur",
    lieu: x.groupe ? `Sénat, groupe ${x.groupe}` : "Sénat", ref: undefined, dep: undefined } as unknown as Fiche;
}

/* LES ÉLUS D'UN DÉPARTEMENT (28/12/2026, porteur : « gondard » ne trouvait pas le maire de Fontainebleau). Les maires et les conseillers
   départementaux sont publiés dans le fichier du département de la commune choisie, déjà lu par « Ma commune » : aucune adresse nouvelle
   (invariant 2). Un maire absent de la source n'est pas repris. */
type PaquetDepartement = { d?: string; communes?: Record<string, { nom: string; maire?: { nom?: string; fonction?: string; debut?: string } | null }>;
  conseil_departemental?: { nom?: string; fonction?: string; debut?: string; canton?: number }[] | null; cantons?: Record<string, string> };
type SourceElus = Source & { maires_maj?: string; locaux?: { departements_maj?: string } };
export function fichesDuDepartement(paquet: PaquetDepartement | null, nomDepartement: string, source: SourceElus | null): Fiche[] {
  if (!paquet || !paquet.communes) return [];
  const src = source || {};
  const commun = { producteur: src.producteur || "", licence: src.licence || "", url: src.url || "" };
  const maires = Object.entries(paquet.communes).flatMap(([insee, c]) => (c.maire && c.maire.nom
    ? [{ ...commun, id: `mai-${insee}`, nom: nomPropre(c.maire.nom), fonction: c.maire.fonction || "Maire", lieu: c.nom, depuis: c.maire.debut || "", maj: src.maires_maj || src.maj || "" }] : []));
  const conseil = (Array.isArray(paquet.conseil_departemental) ? paquet.conseil_departemental : []).flatMap((e, i) => (e && e.nom
    ? [{ ...commun, id: `cd-${paquet.d}-${i}`, nom: nomPropre(e.nom), fonction: ordinal(e.fonction) || "Conseil départemental",
        lieu: [nomDepartement, e.canton != null && paquet.cantons?.[e.canton] ? `canton : ${paquet.cantons[e.canton]}` : ""].filter(Boolean).join(", "),
        depuis: e.debut || "", maj: src.locaux?.departements_maj || src.maj || "" }] : []));
  return [...maires, ...conseil].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
}
