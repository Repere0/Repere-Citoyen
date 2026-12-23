/* LE HUB DES OUTILS CITOYENS (porteur, 27/11/2026). Fonctions pures, éprouvées par tests/outils.test.mjs ; l'écran
 * est app/(onglets)/outils.tsx, la liste src/lib/outils-citoyens.json (embarquée : lisible hors ligne, aucune
 * requête vers ces services tant que le lecteur ne touche pas un lien).
 *
 * « TÉLÉCHARGER L'APP » : sur iPhone ou iPad, l'App Store ; sur Android, le Play Store ; ailleurs (ordinateur), ou si
 * le magasin de cet appareil n'a pas l'application, le site officiel. Aucun logo : ce sont des marques de l'État et
 * des caisses, et Repère ne leur est pas affilié ; le nom est écrit en toutes lettres. */

export type Outil = {
  id: string; nom: string; categorie: string; description_simple: string; url_web: string;
  nom_app?: string; app_store_url: string | null; play_store_url: string | null;
  /* 16/12/2026 (porteur) : le parcours citoyen et la section « Professionnels / par métier » sont distincts ; profils
     (« Je suis… »), besoins (« Je veux… ») et métier sont un regroupement fait par Repère, annoncé comme tel à l'écran. */
  public?: "citoyen" | "pro"; profils?: string[]; besoins?: string[]; metier?: string;
  verification?: { page: string; le: string };
};
export type Choix = { profil?: string | null; besoin?: string | null; categorie?: string | null };
export type Systeme = "ios" | "android" | null;

/* `ios` vient de estIos (lib/installation.ts, seule règle de l'iPhone et de l'iPad dans l'application) : l'écran
   le calcule et le passe ici, pour que ce module reste lisible par les tests de Node sans dépendance. */
/* L'ordre alphabétique sans charger les règles de langue du navigateur (88 ms sur un téléphone lent, 23/12/2026) : même
   ordre que localeCompare("fr") sur la liste publiée, gardé par tests/outils.test.mjs. */
const cleTri = (nom: string) => nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const parNom = (a: { nom: string }, b: { nom: string }) => { const x = cleTri(a.nom), y = cleTri(b.nom); return x < y ? -1 : x > y ? 1 : 0; };
export function systemeMobile(ua: string, ios: boolean): Systeme {
  if (ios) return "ios";
  if (/Android/i.test(ua)) return "android";
  return null;
}

export const aUneApp = (o: Outil) => Boolean(o.app_store_url || o.play_store_url);

/* Où mène « Télécharger l'app », et ce que le lecteur doit savoir avant d'y aller. */
export function lienApp(o: Outil, systeme: Systeme): { url: string; vers: string } {
  if (systeme === "ios" && o.app_store_url) return { url: o.app_store_url, vers: "l'App Store" };
  if (systeme === "android" && o.play_store_url) return { url: o.play_store_url, vers: "le Play Store" };
  return { url: o.url_web, vers: "le site officiel" };
}

const plier = (s: string) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[\u2019']/g, " ");

/* Recherche sur le nom, la description et la catégorie, sans tenir compte des accents ni des majuscules :
   « impot », « Impôts » et « IMPÔTS » trouvent impots.gouv. Chaque mot tapé doit se trouver quelque part. */
export function filtrerOutils(outils: Outil[], recherche: string): Outil[] {
  const mots = plier(recherche).split(/\s+/).filter(Boolean);
  if (!mots.length) return outils;
  return outils.filter(o => {
    const t = plier(`${o.nom} ${o.description_simple} ${o.categorie} ${o.metier || ""} ${o.nom_app || ""} ${(o.besoins || []).join(" ")}`);
    return mots.every(m => t.includes(m));
  });
}

/* Les catégories dans l'ordre FIXE du fichier (aucune valeur attachée à cet ordre), chacune avec ses services par ordre alphabétique ;
   une catégorie vide après recherche n'est pas montrée. */
export function parCategorie(outils: Outil[], ordre: string[]): { categorie: string; outils: Outil[] }[] {
  return ordre
    .map(categorie => ({ categorie, outils: outils.filter(o => o.categorie === categorie).sort(parNom) }))
    .filter(g => g.outils.length > 0);
}

/* « Je suis… » puis « Je veux… », et la tuile de thème : chaque choix restreint la liste ; aucun choix, tout reste. */
export function selectionner(outils: Outil[], { profil, besoin, categorie }: Choix): Outil[] {
  return outils.filter(o => (!profil || (o.profils || []).includes(profil))
    && (!besoin || (o.besoins || []).includes(besoin))
    && (!categorie || o.categorie === categorie || o.metier === categorie));
}

/* Les besoins proposés après un profil : seulement ceux qui mènent à au moins un service (jamais une impasse), dans
   l'ordre fixe du fichier. */
export function besoinsPour(outils: Outil[], profil: string | null | undefined, ordre: string[]): string[] {
  const dispo = new Set(selectionner(outils, { profil }).flatMap(o => o.besoins || []));
  return ordre.filter(b => dispo.has(b));
}

/* Deux sections, dans cet ordre : pour tous (par catégorie), puis professionnels (par métier). Une section vide
   n'est pas montrée. */
export function parSection(outils: Outil[], categories: string[], metiers: string[]): { section: "citoyen" | "pro"; groupes: { categorie: string; outils: Outil[] }[] }[] {
  const citoyens = outils.filter(o => o.public !== "pro");
  const pros = outils.filter(o => o.public === "pro");
  const groupesPro = metiers
    .map(m => ({ categorie: m, outils: pros.filter(o => o.metier === m).sort(parNom) }))
    .filter(g => g.outils.length > 0);
  return [
    { section: "citoyen" as const, groupes: parCategorie(citoyens, categories) },
    { section: "pro" as const, groupes: groupesPro },
  ].filter(s => s.groupes.length > 0);
}

/* 23/12/2026 (porteur : « trop de scrolling, pas assez clair ») : sur téléphone, les métiers se lisent en quatre familles au
   lieu de onze titres dont sept n'avaient qu'un service. Regroupement fait par Repère, ordre fixe ; le métier reste écrit
   sur chaque ligne. Un métier oublié ici ferait disparaître ses services : tests/outils.test.mjs le garde. */
export const FAMILLES_PRO: [string, string[]][] = [
  ["Créer et gérer son activité", ["Tous métiers", "Indépendants et employeurs", "Micro-entrepreneurs", "Employeurs", "Entreprises", "Import, export, transport"]],
  ["Agriculture et artisanat", ["Agriculture", "Artisanat"]],
  ["Marchés publics", ["Marchés publics"]],
  ["Agents publics et collectivités", ["Agents publics et concours", "Collectivités"]],
];
export function parFamille(outils: Outil[]): { categorie: string; outils: Outil[] }[] {
  return FAMILLES_PRO.map(([categorie, metiers]) => ({ categorie, outils: outils.filter(o => o.public === "pro" && metiers.includes(o.metier || "")).sort(parNom) }))
    .filter(g => g.outils.length > 0);
}
