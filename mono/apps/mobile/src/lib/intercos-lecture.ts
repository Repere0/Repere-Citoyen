/* CE QUE FAIT CHAQUE INTERCOMMUNALITÉ (porteur, 26/12/2026). lib/intercos-idf.json vient de BANATIC, la base nationale du ministère de l'Intérieur
 * (outils/banatic_idf.py, relevé à la main sur un runner, daté) : les compétences marquées « OUI », toutes, dans l'ordre de la source. Aucun choix.
 * Sans le fichier : les tests lisent ces règles sans Metro. L'écran passe par lib/intercos.ts. */

const NATURES: Record<string, string> = { CC: "Communauté de communes", CA: "Communauté d'agglomération", CU: "Communauté urbaine", METRO: "Métropole", EPT: "Établissement public territorial" };
export type Releve = { source: { producteur: string; licence: string; url: string; releve_le: string }; categories: Record<string, string>; competences: { nom: string; cat: string | null }[];
  intercos: Record<string, { nom: string; nature: string; communes: number; oui: number[] }> };
export type Interco = { nom: string; dite: string; nature: string; communes: number; familles: { titre: string; noms: string[] }[] };

export function lireInterco(R: Releve, code: string | null | undefined): Interco | null {
  const i = code ? R.intercos[code] : null;
  if (!i || !NATURES[i.nature]) return null;
  const familles = new Map<string, string[]>();
  for (const k of i.oui) { const c = R.competences[k], titre = R.categories[c.cat || "75"]; familles.set(titre, [...(familles.get(titre) || []), c.nom]); }
  const ordre = Object.keys(R.categories).sort().map(k => R.categories[k]);
  return { nom: i.nom, dite: nomDit(i.nom), nature: NATURES[i.nature], communes: i.communes, familles: ordre.filter(t => familles.has(t)).map(t => ({ titre: t, noms: familles.get(t)! })) };
}
/* Le nom de l'établissement public territorial, là où la phrase générale disait « Repère n'a pas encore son nom ». */
export const nommerEpt = (phrase: string, ept: { nom: string } | null | undefined) =>
  ept ? phrase.replace(" Repère n'a pas encore son nom.", ` Il s'appelle ${ept.nom}.`).replace("(Repère n'a pas encore son nom)", `(${ept.nom})`) : phrase;
/* « CA du Pays de Meaux » se dit « la communauté d'agglomération du Pays de Meaux ». Les autres noms restent tels que publiés. */
const SIGLES: Record<string, string> = { CA: "la communauté d'agglomération", CC: "la communauté de communes", CU: "la communauté urbaine" };
const nomDit = (nom: string) => nom.replace(/^(CA|CC|CU)(?: Communauté)? /, (_, x) => SIGLES[x] + " ").replace(/^Métropole /, "la Métropole ").replace(/ \([A-Z]+\)$/, "");
