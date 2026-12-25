/* LES TRAVAUX DU SÉNAT, CÔTÉ LECTEUR (16/12/2026, chantier Sénat ; conditions du porteur de 16 h 34).
 * Règles écrites ici parce que ce fichier est le seul à les appliquer :
 *  - chaque écran porte « Source : Sénat — Licence Ouverte 2.0 » et la date de dernière mise à jour publiée par le
 *    Sénat (condition 1) ; l'agenda, dont la licence n'est pas précisée, le dit ;
 *  - un auteur non rattaché reste écrit tel que publié, sans lien ; aucun compteur par sénateur (condition 2) ;
 *  - les catégories de l'agenda disent « agenda des prochaines semaines », jamais un historique (condition 7). */
import { dateFr, jourParis } from "@repere/core";

export type Auteur = string | { nom: string };
export type Entree = {
  cat: string; date: string; titre: string; url?: string; heure?: string; type?: string; etat?: string; numero?: string;
  themes?: string[]; organisme?: string; resume?: string; titre_long?: string; nature?: string; sort?: string;
  ministere?: string; reponse_le?: string; lieu?: string; categorie_agenda?: string; auteurs?: Auteur[]; role?: string;
};
export type SourceSenat = { producteur: string; url: string; licence: string; modifie?: string | null; indisponible?: boolean };
export type Categorie = { cat: string; libelle: string; fichiers: string[]; entrees: number; source: string; fenetre?: string; du?: string | null; au?: string | null };
export type IndexSenat = { v: number; genere_le: string; depuis: string; sources: Record<string, SourceSenat>; categories: Categorie[]; senateurs: string[]; noms: Record<string, string> };

/* La date de mise à jour publiée par le Sénat (en-tête Last-Modified relevé à la collecte), au jour de Paris. */
export function dateMiseAJour(src?: SourceSenat | null): string | null {
  if (!src || !src.modifie) return null;
  const d = new Date(src.modifie);
  return Number.isNaN(d.getTime()) ? null : jourParis(d);
}
/* La ligne de source visible sur chaque écran (condition 1). */
export function ligneSourceSenat(src?: SourceSenat | null, releveLe?: string | null): string {
  if (!src) return "Source : Sénat.";
  const maj = dateMiseAJour(src);
  const licence = /ouverte/i.test(src.licence) ? `Licence Ouverte 2.0` : `licence ${src.licence}`;
  return `Source : Sénat — ${licence}${maj ? ` · mise à jour par le Sénat le ${dateFr(maj)}` : releveLe ? ` · relevé par Repère le ${dateFr(releveLe)}` : ""}.`;
}
/* « agenda des prochaines semaines, du … au … » ; l'agenda injoignable à la collecte se dit aussi. */
/* La fenêtre est celle de tout l'agenda relevé (de la première à la dernière date publiée, toutes catégories de
   l'agenda confondues) : une catégorie avec une seule réunion ne fait pas croire à une fenêtre d'un jour. */
export function phraseFenetre(c: Categorie, src?: SourceSenat | null, toutes: Categorie[] = [c]): string | null {
  if (c.fenetre !== "agenda") return null;
  if (src && src.indisponible) return "L'agenda du Sénat n'a pas pu être relevé lors de la dernière collecte : cette liste est vide pour cette raison, pas faute de travaux.";
  const ag = toutes.filter(x => x.fenetre === "agenda");
  const du = ag.map(x => x.du).filter(Boolean).sort()[0];
  const au = ag.map(x => x.au).filter(Boolean).sort().reverse()[0];
  return `Agenda des prochaines semaines${du && au && du !== au ? `, du ${dateFr(du)} au ${dateFr(au)}` : du ? `, au ${dateFr(du)}` : ""} : ce n'est pas un historique complet.`;
}
/* Un auteur : rattaché (matricule -> nom de l'index, lien vers la fiche) ou tel que publié, sans lien. */
export function lireAuteur(a: Auteur, noms: Record<string, string>): { nom: string; matricule?: string } {
  return typeof a === "string" ? { nom: noms[a] || a, matricule: a } : { nom: a.nom };
}
const plat = (t: string) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export type Filtre = { q?: string; theme?: string | null; organisme?: string | null; matricule?: string | null };
export function filtrer(es: Entree[], f: Filtre): Entree[] {
  const q = plat((f.q || "").trim());
  return es.filter(e => (!q || plat(`${e.titre} ${e.titre_long || ""}`).includes(q))
    && (!f.theme || (e.themes || []).includes(f.theme))
    && (!f.organisme || e.organisme === f.organisme)
    && (!f.matricule || (e.auteurs || []).some(a => a === f.matricule)));
}
/* Les valeurs présentes, dans l'ordre alphabétique : un filtre ne mène jamais à vide, et rien n'est trié par nombre. */
export const themesDe = (es: Entree[]) => [...new Set(es.flatMap(e => e.themes || []))].sort((a, b) => a.localeCompare(b, "fr"));
export const organismesDe = (es: Entree[]) => [...new Set(es.map(e => e.organisme).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "fr"));
export const NATURES: Record<string, string> = { QE: "Question écrite", QOSD: "Question orale sans débat", QG: "Question d'actualité au Gouvernement", QO: "Question orale", QC: "Question crible" };
export const natureLisible = (n?: string) => (n ? NATURES[n] || n : null);
/* La source d'une catégorie (clé de l'index : ppl, rapports, questions, agenda). */
export const sourceDe = (ix: IndexSenat | null, c?: Categorie | null) => (ix && c ? ix.sources[c.source] || null : null);
/* L'ordre d'une liste : par date, jamais par nombre. Les travaux publiés, les plus récents d'abord ; l'agenda, dans
   l'ordre du calendrier (la prochaine réunion d'abord). */
export function ordonner(es: Entree[], agenda: boolean): Entree[] {
  const cle = (e: Entree) => `${e.date || ""} ${e.heure || ""}`;
  return [...es].sort((a, b) => (agenda ? cle(a).localeCompare(cle(b)) : cle(b).localeCompare(cle(a))));
}

/* UN DOSSIER, SES DOCUMENTS (porteur, 25/12/2026) : le Sénat dépose un même rapport en plusieurs documents (« … - Rapport »,
 * « … - Comptes rendus »), publiés chacun avec le même numéro et la même date. Deux cartes presque pareilles se lisaient comme
 * un doublon : les documents d'un même numéro ET d'un même titre se rangent sous une seule carte. Rien n'est rapproché
 * autrement. La date est celle du DÉPÔT du rapport, jamais celle de l'ouverture de la commission, que la source ne donne pas. */
export type Dossier = { cle: string; titre: string; docs: { nature: string; e: Entree }[] };
const NATURE = /^(?:recueil de |liste des )?(?:rapports?|annexes?|comptes?[ -]rendus?|tome|volume|documents?|auditions?)\b/i;
/* « Titre - Comptes rendus » : on coupe au premier « - » suivi d'une nature connue. Un découpage, pas une seule grande expression :
   celle-ci ralentissait sur un titre fait de nombreux espaces (CodeQL, 25/12/2026). */
function couper(texte: string): { titre: string; nature: string } | null {
  const m = String(texte || "").split(" - ");
  for (let i = 1; i < m.length; i++) if (NATURE.test(m[i].trim())) return { titre: m.slice(0, i).join(" - ").trim(), nature: m.slice(i).join(" - ").trim() };
  return null;
}
const ordreNature = (n: string) => (/^rapport/i.test(n) ? 0 : /^annexe/i.test(n) ? 1 : 2);
export function regrouper(es: Entree[]): (Entree | Dossier)[] {
  const lire = (e: Entree) => {
    const n = e.cat === "rapports" || e.cat === "enquetes" ? /\/(r\d{2}-\d+)-\d+(?:-notice)?\.html$/.exec(e.url || "") : null, t = n && couper(e.titre);
    return n && t && t.titre ? { cle: `${n[1]}|${t.titre}`, ...t } : null;
  };
  const par = new Map<string, Dossier>(), sortie: (Entree | Dossier)[] = [];
  for (const e of es) {
    const l = lire(e);
    if (!l) { sortie.push(e); continue; }
    const deja = par.get(l.cle);
    if (deja) { deja.docs.push({ nature: l.nature, e }); continue; }
    const d: Dossier = { cle: l.cle, titre: l.titre, docs: [{ nature: l.nature, e }] };
    par.set(l.cle, d); sortie.push(d);
  }
  for (const d of par.values()) {
    d.docs.sort((a, b) => ordreNature(a.nature) - ordreNature(b.nature) || (a.e.url || "").localeCompare(b.e.url || "", "fr", { numeric: true }));
    /* Deux documents du même nom : on les distingue par leur place, sans inventer un numéro de tome. */
    const noms = d.docs.map(x => x.nature);
    d.docs = d.docs.map((x, i) => noms.filter(n => n === x.nature).length > 1
      ? { ...x, nature: `${x.nature}, document ${noms.slice(0, i + 1).filter(n => n === x.nature).length}` } : x);
  }
  return sortie.map(x => ("docs" in x && x.docs.length === 1 ? x.docs[0].e : x));
}
export const estDossier = (x: Entree | Dossier): x is Dossier => "docs" in x;
/* « CE Universités » : l'abréviation du Sénat, écrite en entier. */
export const organismeLisible = (o?: string | null) => (o ? o.replace(/^CE\s+/, "Commission d'enquête : ") : null);

/* LES RESPONSABILITÉS, PAR NATURE (porteur, 25/12/2026) : la nature publiée par le Sénat ; la commission permanente d'abord,
 * chaque sénateur en ayant une, puis l'ordre alphabétique des natures et des organismes. Aucun compte. */
export type Appartenance = { organisme: string; type?: string | null; depuis?: string | null; fonction?: string | null };
const PLURIEL: Record<string, string> = { "Délégation": "Délégations", "Commission d'enquête": "Commissions d'enquête", "Mission": "Missions" };
export function parNature(as: Appartenance[]): { nature: string; organismes: Appartenance[] }[] {
  const g = new Map<string, Appartenance[]>();
  for (const a of as) {
    const t = /^mission/i.test(a.type || "") ? "Mission" : a.type || "Autres organismes";
    g.set(t, [...(g.get(t) || []), a]);
  }
  return [...g].map(([t, o]) => ({ nature: o.length > 1 ? PLURIEL[t] || t : t, organismes: o.sort((a, b) => a.organisme.localeCompare(b.organisme, "fr")) }))
    .sort((a, b) => Number(/^Commission permanente/.test(b.nature)) - Number(/^Commission permanente/.test(a.nature)) || a.nature.localeCompare(b.nature, "fr"));
}
/* Les faits datés les plus récents, tous types mêlés ; un document à venir n'en est pas un. */
export const faitsRecents = (es: Entree[], jour: string, n = 5): (Entree | Dossier)[] =>
  regrouper([...es].filter(e => e.date && e.date <= jour).sort((a, b) => b.date.localeCompare(a.date))).slice(0, n);
