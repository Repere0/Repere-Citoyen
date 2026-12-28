/* RÉFÉRENCEMENT (porteur, 26/11/2026 : « meta description sur les pages principales, sitemap.xml, robots.txt »).
 *
 * L'application est une page unique : un seul index.html sert tous les écrans. Google exécute le JavaScript, mais
 * pas les aperçus de lien (WhatsApp, réseaux) : on écrit donc, au build, une copie de index.html PAR ÉCRAN PRINCIPAL
 * avec son titre et sa description (Cloudflare Pages sert /finances depuis finances.html). Le même JavaScript démarre
 * ensuite : rien ne change pour le lecteur.
 *
 * PAS de page par commune : la commune vit après le « # » pour que le serveur ne sache jamais laquelle est lue
 * (invariant 2). Le titre propre à la commune est posé dans le navigateur (lib/meta.ts), pas indexable à part.
 *
 * INDEXATION SEULEMENT EN PRODUCTION : sans ADRESSE_SITE (aperçus de branche, builds locaux), robots.txt interdit
 * tout. Un aperçu indexé ferait concurrence au vrai site avec des pages non relues. */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import HUB from "../src/lib/hub-2027.json" with { type: "json" };
import TEXTES from "./textes.mjs";
import { avecSansJs, contenusSansJs, ecrireSenateurs } from "./sans-js.mjs";

/* `pied` : ce qu'écrit le bas de l'image d'aperçu (public/og/<chemin>.jpg, outils/og_image.py). */
export const PAGES = [
  { chemin: "finances", pied: "Sources : OFGL et DGCL", titre: "Budget de ma commune", description: "Le budget de votre commune d'Île-de-France : dépenses, recettes, dette, projets. Chiffres officiels de l'OFGL, sourcés et datés." },
  { chemin: "qui-decide", pied: "Sources : Répertoire national des élus, ministère de l'Intérieur", titre: "Qui décide chez moi", description: "Maire, conseil municipal, intercommunalité, département, région, député : qui décide quoi pour votre commune d'Île-de-France." },
  { chemin: "chez-vous", pied: "Sources : OFGL, DGCL, ministère de l'Intérieur, Assemblée nationale", titre: "Ma commune", description: "Ce qui se passe chez vous : budget, élus, projets et votes, avec leurs sources officielles." },
  { chemin: "scrutins", pied: "Sources : Assemblée nationale et Sénat", titre: "Les votes du Parlement", description: "Les scrutins de l'Assemblée nationale et du Sénat : ce qui a été voté, par qui, avec le lien vers le texte officiel." },
  { chemin: "a-venir", pied: "Sources : Agendas de l'Assemblée nationale et du Sénat", titre: "Calendrier", description: "Les séances du Parlement et les rendez-vous de la vie publique, semaine par semaine, d'après les agendas officiels." },
  { chemin: "presidentielle-2027", pied: HUB.pied, titre: HUB.titre, description: HUB.description },
  { chemin: "candidats", pied: "Liste non officielle, chaque ligne avec sa source", titre: "Candidats déclarés", description: "Qui se déclare candidat à la présidentielle de 2027 : liste non officielle, dans l'ordre des déclarations, chaque ligne avec sa source. Ni programme, ni commentaire." },
  { chemin: "presidentielles-passees", pied: "Source : décisions du Conseil constitutionnel", titre: "Présidentielles depuis 1965", description: "Inscrits, votants, abstention, blancs et nuls à chaque tour des élections présidentielles depuis 1965, d'après le Conseil constitutionnel." },
  { chemin: "elections", pied: "Source : Service public", titre: "Quand voter, et comment", description: "Les dates des élections, l'inscription sur les listes, la procuration et le bureau de vote, d'après le service public. Aucun candidat, aucune opinion." },
  { chemin: "dictionnaire", pied: "Sources : Textes et sites officiels", titre: "Dictionnaire citoyen", description: "Les mots de la vie publique expliqués simplement : 49.3, navette parlementaire, motion de censure, budget communal…" },
  { chemin: "quiz", pied: "Dictionnaire citoyen de Repère", titre: "Quiz civique", description: "Testez votre culture civique : une définition, quatre mots, un seul juste. Rien n'est collecté." },
  { chemin: "outils", pied: "Sources : Sites officiels de l'administration", titre: "Démarches et services publics", description: "Les démarches et les services publics en ligne, avec le lien vers le site officiel de chacun." },
  { chemin: "elus", pied: "Sources : Ministère de l'Intérieur, Assemblée nationale, Sénat", titre: "Les élus", description: "L'annuaire des élus : maires d'Île-de-France, députés, sénateurs, avec leurs sources officielles." },
  { chemin: "budget-territoire", pied: "Source : OFGL, Licence Ouverte 2.0", titre: "Budget du département et de la région", description: "Dépenses, investissement et dette par habitant de votre département et de votre région, d'après les comptes publiés par l'OFGL." },
  { chemin: "rapports-publics", pied: "Source : Vie-publique.fr/DILA, Licence Ouverte 2.0", titre: "Rapports publics", description: "Le catalogue officiel des rapports remis au Gouvernement et publiés par le Parlement, la Cour des comptes et d'autres organismes, avec le lien vers chacun." },
  { chemin: "aides-consultations", pied: "Sources : Région Île-de-France et vie-publique.fr", titre: "Aides et consultations", description: "Sept aides de la Région Île-de-France pour les particuliers et les consultations nationales ouvertes, avec le lien vers le site officiel de chacune." },
  { chemin: "sources", pied: "Producteur, licence et date de chaque donnée", titre: "Sources et dates", description: "D'où vient chaque donnée de Repère : producteur, licence, date de la source et date du relevé." },
  { chemin: "donnees-etat", pied: "Refait à chaque publication, à partir des données servies", titre: "Couverture des données", description: "Ce que Repère a, et ce qui manque, pour chaque commune d'Île-de-France : élus, budget, projets aidés, délibérations." },
  { chemin: "soutenir", pied: "Projet indépendant, sans publicité ni traceur", titre: "Soutenir Repère", description: "Repère est indépendant, sans publicité ni traceur. Comment le faire connaître et y contribuer." },
  /* 25/12/2026 : les textes publics (manifeste, charte de refus) portent leur titre et leur description dans leur propre fichier. */
  ...Object.entries(TEXTES).map(([chemin, t]) => ({ chemin, pied: t.pied, titre: t.titre, description: t.description })),
];

/* LES FICHES (28/12/2026) : ouvertes par un lien partagé, elles montraient l'aperçu de l'accueil. Un titre et une phrase vrais pour toute fiche ; jamais
   un nom ni une image par élu (porteur, 24/12/2026). Hors du plan du site ; sans og:url, qui ramènerait à l'accueil. */
export const FICHES = [
  { fiche: "elu", titre: "Fiche d'un élu", description: "Sa fonction, son mandat et, quand la source les publie, ses votes et ses questions. Sources officielles, sans avis ni classement." },
  { fiche: "annuaire-fiche", titre: "Fiche d'un élu", description: "Sa fonction, son mandat et, quand la source les publie, ses votes et ses questions. Sources officielles, sans avis ni classement." },
  { fiche: "senateur", titre: "Fiche d'un sénateur ou d'une sénatrice", description: "Sa circonscription, son groupe et ses travaux publiés par le Sénat, avec les sources officielles." },
];

const echapper = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* index.html -> la page d'un écran : titre, description, og:title, og:description remplacés. Échoue si une balise manque :
   on ne publie pas une page qui garderait la description de l'accueil en croyant l'avoir changée. */
export function pageEcran(html, { titre, description, chemin }, nomSite = "Repère") {
  const t = `${titre} - ${nomSite}`; /* même forme que titreOnglet (« Finances - Repère ») */
  const remplacer = (motif, par, quoi) => { if (!motif.test(html)) throw new Error(`seo : ${quoi} introuvable dans index.html`); html = html.replace(motif, par); };
  remplacer(/<title>[^<]*<\/title>/, `<title>${echapper(t)}</title>`, "<title>");
  remplacer(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${echapper(description)}" />`, "meta description");
  remplacer(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${echapper(t)}" />`, "og:title");
  remplacer(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${echapper(description)}" />`, "og:description");
  /* 09/12/2026 : les balises de X suivent, quand la page les porte (production : adresse publique connue). */
  html = html.replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${echapper(t)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${echapper(description)}" />`);
  /* 24/12/2026 (porteur, Bloc 1 P0) : chaque écran a son image et son adresse. Sans adresse publique, ces balises n'existent pas. */
  if (chemin) html = html.replace(/(<meta property="og:url" content="[^"]*)\/"/, `$1/${chemin}"`)
    .replace(/(<meta (?:property="og|name="twitter):image" content="[^"]*)\/og-image\.jpg"/g, `$1/og/${chemin}.jpg"`)
    .replace(/<meta property="og:image:alt" content="[^"]*"\s*\/?>/, `<meta property="og:image:alt" content="${echapper(t)}" />`);
  return html;
}

export function robots(adresse) {
  if (!adresse) return "# Aperçu ou build local : rien à indexer.\nUser-agent: *\nDisallow: /\n";
  return `User-agent: *\nAllow: /\nDisallow: /data/\n\nSitemap: ${adresse.replace(/\/$/, "")}/sitemap.xml\n`;
}

/* LES FAMILLES QUE LE PLAN DOIT PORTER (porteur, 24/12/2026). Une fiche de député (/elu?…) et la page d'une commune n'y sont pas :
   elles n'ont pas d'adresse à elles, et celle d'une commune est interdite (invariant 2). */
export const FAMILLES_DU_PLAN = { accueil: /\/$/, Parlement: /\/scrutins$/, Calendrier: /\/a-venir$/, Dictionnaire: /\/dictionnaire$/, Démarches: /\/outils$/, sénateurs: /\/senateur\/\d{5}[A-Z]$/ };
export function famillesAbsentes(plan) {
  const adresses = [...plan.matchAll(/<loc>([^<]*)<\/loc>/g)].map(m => m[1]);
  return Object.entries(FAMILLES_DU_PLAN).filter(([, motif]) => !adresses.some(a => motif.test(a))).map(([nom]) => nom);
}
/* Seulement les pages réellement écrites : la liste et les fiches de sénateurs, toutes ou aucune (scripts/sans-js.mjs). */
const pagesSenateurs = dist => !existsSync(join(dist, "senateurs.html")) ? []
  : ["senateurs", ...readdirSync(join(dist, "senateur")).filter(f => /^\d{5}[A-Z]\.html$/.test(f)).sort().map(f => `senateur/${f.slice(0, -5)}`)];

export function sitemap(adresse, jour, enPlus = []) {
  const base = adresse.replace(/\/$/, "");
  const url = c => `  <url><loc>${echapper(`${base}/${c}`)}</loc><lastmod>${jour}</lastmod></url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["", ...PAGES.map(p => p.chemin), ...enPlus].map(url).join("\n")}\n</urlset>\n`;
}

/* Au build. `adresse` : process.env.ADRESSE_SITE (production seulement). `jour` : AAAA-MM-JJ, heure de Paris. */
export function ecrireSeo(dist, { adresse = process.env.ADRESSE_SITE || "", jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date()) } = {}) {
  const index = readFileSync(join(dist, "index.html"), "utf8");
  const sansJs = contenusSansJs(dist);
  for (const p of PAGES) {
    const page = pageEcran(index, p);
    writeFileSync(join(dist, `${p.chemin}.html`), sansJs[p.chemin] ? avecSansJs(page, sansJs[p.chemin]) : page);
  }
  for (const f of FICHES) writeFileSync(join(dist, `${f.fiche}.html`), pageEcran(index, f).replace(/<meta property="og:url"[^>]*>\n?/, ""));
  /* L'accueil en dernier : les autres pages partent de l'index nu. */
  writeFileSync(join(dist, "index.html"), avecSansJs(index, sansJs[""]));
  const senateurs = ecrireSenateurs(dist);
  writeFileSync(join(dist, "robots.txt"), robots(adresse));
  const plan = adresse ? sitemap(adresse, jour, pagesSenateurs(dist)) : null;
  if (plan) writeFileSync(join(dist, "sitemap.xml"), plan);
  return { pages: PAGES.length, senateurs, indexable: !!adresse, ...(plan ? { adresses: plan.split("<loc>").length - 1, absentes: famillesAbsentes(plan) } : {}) };
}
