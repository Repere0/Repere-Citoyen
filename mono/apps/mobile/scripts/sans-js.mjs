/* DES PAGES LISIBLES SANS JAVASCRIPT (ADR 0031, porteur, 23/12/2026 : « oui pour Calendrier seul d'abord »).
 *
 * Écrites à la CONSTRUCTION, dans la balise <noscript> de la page d'un écran (scripts/seo.mjs) : aucun serveur (invariant 1),
 * et aucune adresse nouvelle, donc aucune commune dans une adresse (invariant 2). Avec JavaScript, rien ne change : le
 * navigateur n'affiche pas <noscript>, et l'application lit les données du jour comme avant.
 *
 * INVARIANT 9 : une page écrite ne sait pas quel jour on la lit. Elle dit donc QUAND elle a été écrite, qu'elle ne se met pas
 * à jour seule, et la date du relevé de chaque agenda. Elle ne dit jamais « aujourd'hui » ni « à jour ».
 * Mêmes phrases et mêmes calculs que l'écran, par @repere/core. */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import TEXTES from "./textes.mjs";
import DATES from "../src/lib/elections-dates.json" with { type: "json" };
import PASSEES from "../src/lib/presidentielles-passees.json" with { type: "json" };
import HUB from "../src/lib/hub-2027.json" with { type: "json" };
import { jourParis, minuteParis, rendezVous } from "../../../packages/core/src/aujourdhui.js";
import { phraseAgendaAncien, regrouperParJour, titreEnClair } from "../../../packages/core/src/calendrier.js";
import { dateFr, heureFr, jourFr } from "../../../packages/core/src/format.js";
import { GLOSSAIRE } from "../../../packages/core/src/mots.js";
import { faitsDuTour, parAnnee, participationAnnee, phraseParticipation } from "../../../packages/core/src/presidentielles-passees.js";
import { decompteLisible } from "../../../packages/core/src/votes.js";

export const echapper = s => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/* Un lien interne ne vient que de nos propres textes ; sa liste fermée est gardée par tests/sans-js.test.mjs. */
const lien = (url, texte) => (/^\/[a-z0-9-]+$/.test(String(url || "")) ? `<a href="${url}">${echapper(texte)}</a>` : /^https:\/\//.test(String(url || "")) ? `<a href="${echapper(url)}" rel="noopener">${echapper(texte)}</a>` : echapper(texte));
const majuscule = t => t.charAt(0).toUpperCase() + t.slice(1);
const insecable = t => t.replace(/ /g, "\u00a0");

/* La page de l'application est fixe et sombre (scripts/pwa.mjs) : ici on lit et on défile comme sur une page ordinaire. */
const FEUILLE = "body{margin:0;background:#09090B;color:#FAFAFA;font:16px/1.5 system-ui,sans-serif}main{max-width:720px;margin:0 auto;padding:24px 16px 64px;overflow-wrap:anywhere}"
  + "h1{font-size:28px;line-height:1.2}h2{font-size:20px;margin:32px 0 8px}ul{list-style:none;margin:0;padding:0}li{padding:12px 0;border-top:1px solid #3F3F46}"
  + "main p{margin:8px 0}main small{display:block;font-size:14px;color:#A1A1AA}main a{color:inherit;display:inline-block;padding:12px 0}main a:focus-visible{outline:3px solid #FAFAFA;outline-offset:2px}main nav a{margin-right:24px}dt{margin-top:16px}dd{margin:0}";
const STYLE = "<style>#ouverture,#root{display:none!important}html,body{position:static!important;height:auto!important;overflow:visible!important;overscroll-behavior:auto!important}" + FEUILLE + "</style>";

const ecrite = (maintenant, suite) => { const m = minuteParis(maintenant); return `<p>Page écrite le ${echapper(jourFr(m))} à ${echapper(insecable(heureFr(m)))}, heure de Paris. Elle ne se met pas à jour toute seule : ${suite}.</p>`; };
/* Les seules pages reliées entre elles. Aucune ne porte une commune (invariant 2). */
const NAVIGATION = `<nav aria-label="Pages lisibles sans JavaScript"><a href="/">Accueil</a><a href="/a-venir">Calendrier</a><a href="/scrutins">Parlement</a><a href="/dictionnaire">Dictionnaire</a><a href="/manifeste">Manifeste</a><a href="/charte-de-refus">Nos refus</a><a href="/neutralite-2027">Neutralité 2027</a><a href="/presidentielle-2027">Présidentielle 2027</a></nav>`;
const PIED = `<p>Repère a besoin de JavaScript pour afficher votre commune, les votes et les budgets. Activez-le dans les réglages de votre navigateur, puis rechargez la page.</p>${NAVIGATION}</main>`;
const source = (s, releve, texte) => `<p>${echapper(s.producteur_affiche || s.producteur || "Producteur non écrit")}, licence : ${echapper(s.licence || "non précisée")}, relevé par Repère le ${echapper(releve ? dateFr(releve) : "(date non écrite)")}. ${lien(s.url, texte)}</p>`;

const AGENDAS = [
  ["Assemblée nationale", "agendaAN", "de l'Assemblée nationale", "https://www.assemblee-nationale.fr/dyn/agendas"],
  ["Sénat", "cal", "du Sénat", "https://www.senat.fr/agenda"],
];

function heures(g) {
  return g.debuts.map((d, i) => { const h = heureFr(d), fin = g.fins[i] ? heureFr(g.fins[i]) : ""; return h && insecable(fin ? `${h} à ${fin}` : h); }).filter(Boolean).join(", ") || "Heure non publiée";
}

export function calendrier({ agendaAN = null, cal = null, maintenant = new Date() }) {
  const limite = jourParis(new Date(maintenant.getTime() + 14 * 864e5));
  const groupes = regrouperParJour(rendezVous({ agendaAN, cal, maintenant }).aVenir).filter(g => g.jour < limite);
  const jours = [...new Set(groupes.map(g => g.jour))];
  const lus = { agendaAN, cal }, recus = AGENDAS.filter(([, cle]) => Array.isArray(lus[cle]?.evenements));
  const rdv = g => {
    const clair = titreEnClair(g.titre), n = g.points?.length || 0;
    return `<li><strong>${echapper(heures(g))}</strong> · ${echapper([g.institution, g.categorie, g.lieu].filter(Boolean).join(" · "))}`
      + (clair ? `<p>${echapper(clair)}</p><small>${echapper(g.titre)}</small>` : `<p>${echapper(g.titre)}</p>`)
      + (n ? `<small>${n} ${n > 1 ? "autres points" : "autre point"} à l'ordre du jour, sur l'agenda officiel.</small>` : "") + "</li>";
  };
  const vide = recus.length ? "<p>Les agendas relevés ne portent aucun rendez-vous pour les quatorze jours qui suivent cette date.</p>" : "";
  return `<main><h1>Le calendrier du Parlement</h1>`
    + ecrite(maintenant, "un rendez-vous a pu changer depuis")
    + (jours.map(j => `<h2>${echapper(majuscule(jourFr(j)))}</h2><ul>${groupes.filter(g => g.jour === j).map(rdv).join("")}</ul>`).join("") || vide)
    + `<h2>Sources</h2>` + AGENDAS.map(([inst, cle, de, officiel]) => {
      const s = lus[cle]?.source || {};
      if (!Array.isArray(lus[cle]?.evenements)) return `<p>L'agenda ${de} n'était pas disponible quand cette page a été écrite. ${lien(officiel, `Voir l'agenda officiel ${de}`)}</p>`;
      const ancien = phraseAgendaAncien(inst, s.releve_le, maintenant);
      return `<p>${echapper(s.producteur_affiche || s.producteur || inst)}, licence : ${echapper(s.licence || "non précisée")}, relevé par Repère le ${echapper(s.releve_le ? dateFr(s.releve_le) : "(date non écrite)")}. ${ancien ? echapper(ancien) + " " : ""}`
        + `${lien(s.url || officiel, `Voir l'agenda officiel ${de}`)}</p>`;
    }).join("")
    + `<p>Sous réserve de modification : l'agenda peut changer, le site officiel fait foi.</p>`
    + PIED;
}

/* LES DERNIERS VOTES SOLENNELS (scrutins.json) : ceux que la source range ainsi, du plus récent au plus ancien. Repère n'en
   choisit aucun. Résultat et décompte en toutes lettres, sans couleur (invariant 7). */
function votes(cat, combien) {
  const l = Array.isArray(cat?.scrutins) ? cat.scrutins : [];
  if (!l.length) return `<p>Les votes n'étaient pas disponibles quand cette page a été écrite. ${lien("https://www.assemblee-nationale.fr/dyn/17/scrutins", "Voir les scrutins officiels")}</p>`;
  return "<ul>" + [...l].sort((a, b) => String(b.d).localeCompare(String(a.d))).slice(0, combien).map(v => {
    /* Motion de censure : seuls les « pour » sont comptés, la note le dit (la règle lit le type, ici « tv »). */
    const lu = decompteLisible({ ...v, ty: v.ty || v.tv }), dec = [lu.phrase, lu.note].filter(Boolean).join(". ");
    return `<li><strong>${echapper(dateFr(v.d))}</strong> · ${echapper(v.sl || v.s || "résultat non publié")}<p>${echapper(majuscule(String(v.t || "").trim()))}</p>`
      + (dec ? `<small>${echapper(dec)}</small>` : "") + (cat.url_scrutin && v.n ? lien(cat.url_scrutin + v.n, `Voir le scrutin officiel n° ${v.n}`) : "") + "</li>";
  }).join("") + "</ul>" + (cat.source ? source(cat.source, cat.source.releve_le, "Voir la source") : "");
}

export function accueil({ cat = null, maintenant = new Date() }) {
  return `<main><h1>La vie publique, près de chez vous.</h1><p>Repère répond à deux questions pour votre commune d'Île-de-France : qui décide chez moi, et où va mon argent. Chaque information porte sa source officielle et sa date.</p>`
    + ecrite(maintenant, "un vote plus récent peut manquer") + `<h2>Le dernier vote solennel de l'Assemblée nationale</h2>` + votes(cat, 1) + PIED;
}

export function parlement({ cat = null, senateurs = null, maintenant = new Date() }) {
  return `<main><h1>Les votes du Parlement</h1>` + ecrite(maintenant, "un vote plus récent peut manquer")
    + `<h2>Derniers votes solennels de l'Assemblée nationale</h2>` + votes(cat, 10)
    + `<h2>Les sénateurs</h2><p>${senateurs?.length ? `<a href="/senateurs">Voir les ${senateurs.length} sénateurs en fonction, par ordre alphabétique</a>` : lien(LISTE_SENAT, "Voir la liste officielle des sénateurs")}</p>` + PIED;
}

export function dictionnaire({ maintenant = new Date() } = {}) {
  const tri = x => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const mots = Object.values(GLOSSAIRE).sort((a, b) => tri(a.titre).localeCompare(tri(b.titre), "fr"));
  return `<main><h1>Dictionnaire citoyen</h1><p>Les mots de la vie publique, expliqués simplement. Définitions vérifiées par Repère.</p>` + ecrite(maintenant, "une définition a pu être précisée depuis")
    + `<dl>${mots.map(m => `<dt><strong>${echapper(m.titre)}</strong></dt><dd>${echapper(m.corps)}</dd>`).join("")}</dl>` + PIED;
}

/* LES SÉNATEURS : TOUS OU AUCUN, par ordre alphabétique (invariant 3). Leur identifiant est celui du Sénat. Jamais un nombre de
   travaux, une présence, un patrimoine (invariant 8), ni une photo ici : la fiche complète est dans l'application. */
const LISTE_SENAT = "https://www.senat.fr/senateurs/senatl.html";
export function lireSenateurs(lire) {
  const ix = lire("senat/travaux/index.json"), mats = Array.isArray(ix?.senateurs) ? ix.senateurs : [];
  const officielles = new Map((lire("senateurs.json")?.senateurs || []).map(s => [s.id, s]));
  const l = mats.map(mat => (/^\d{5}[A-Z]$/.test(mat) ? { mat, ...lire(`senat/senateurs/${mat}.json`)?.senateur, officielle: officielles.get(mat) } : null));
  if (!l.length || l.some(s => !s?.nom)) return { liste: [], source: null, releve: null };
  const cle = s => `${s.nom} ${s.prenom}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return { liste: l.sort((a, b) => (cle(a) < cle(b) ? -1 : 1)), source: ix.sources?.general || {}, releve: ix.genere_le };
}
const titreDe = s => (s.officielle?.civilite === "Mme" ? "Sénatrice" : s.officielle?.civilite ? "Sénateur" : null);
export function ficheSenateur(s, { source: src, releve }, maintenant = new Date()) {
  const officielle = /^https:\/\/www\.senat\.fr\//.test(s.officielle?.fiche || "") ? s.officielle.fiche : null;
  const membre = [...(s.appartenances || [])].sort((a, b) => a.organisme.localeCompare(b.organisme, "fr"));
  return `<main><h1>${echapper(`${s.prenom} ${s.nom}`)}</h1><p>${echapper([titreDe(s), s.circonscription, s.groupe].filter(Boolean).join(" · "))}</p>`
    + (s.debut_mandat ? `<p>Mandat en cours depuis le ${echapper(dateFr(s.debut_mandat))}</p>` : "")
    + (membre.length ? `<h2>Membre de</h2><ul>${membre.map(a => `<li>${echapper(a.organisme)}<small>${echapper([a.fonction, a.depuis ? `depuis le ${dateFr(a.depuis)}` : null].filter(Boolean).join(" · "))}</small></li>`).join("")}</ul>` : "")
    + `<h2>En savoir plus</h2><p><a href="/senateurs">Tous les sénateurs, par ordre alphabétique</a></p><p><a href="/senateur?m=${s.mat}">Ses travaux publiés, dans l'application (JavaScript nécessaire)</a></p><p>${lien(officielle || LISTE_SENAT, officielle ? "Sa fiche officielle sur senat.fr" : "La liste des sénateurs sur senat.fr")}</p>`
    + `<h2>Source</h2>` + source(src, releve, "Voir les données du Sénat") + ecrite(maintenant, "un mandat ou une fonction a pu changer depuis") + NAVIGATION + "</main>";
}
export function listeSenateurs({ liste, source: src, releve }, maintenant = new Date()) {
  return `<main><h1>Les sénateurs en fonction</h1><p>Par ordre alphabétique.</p>` + ecrite(maintenant, "un sénateur a pu être remplacé depuis")
    + `<ul>${liste.map(s => `<li><a href="/senateur/${s.mat}">${echapper(`${s.prenom} ${s.nom}`)}</a><small>${echapper([s.circonscription, s.groupe].filter(Boolean).join(" · "))}</small></li>`).join("")}</ul><h2>Source</h2>`
    + source(src, releve, "Voir les données du Sénat") + NAVIGATION + "</main>";
}
/* Une page entière, sans script : elle n'ouvre pas l'application, elle y mène. */
const pageSeule = (titre, description, contenu) => `<!DOCTYPE html>\n<html lang="fr"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="color-scheme" content="dark" />`
  + `<title>${echapper(titre)} - Repère</title><meta name="description" content="${echapper(description)}" /><link rel="icon" href="/icon-192.png" /><style>${FEUILLE}</style></head><body>${contenu}</body></html>\n`;

/* Remplace le message « Repère a besoin de JavaScript » par le contenu. Balise introuvable : erreur, on ne publie pas une page
   qu'on croit lisible. */
export function avecSansJs(html, contenu) {
  if (!/<noscript>[\s\S]*?<\/noscript>/.test(html)) throw new Error("sans-js : balise <noscript> introuvable");
  return html.replace(/<noscript>[\s\S]*?<\/noscript>/, () => `<noscript>${STYLE}${contenu}</noscript>`);
}

/* Les écrans qui ont une version lisible sans JavaScript. Un fichier absent se dit dans la page ; il n'arrête pas la construction. */
/* LES TEXTES PUBLICS (25/12/2026) : le texte entier, le même que l'écran, avec sa date. Ils n'ont pas de donnée qui vieillit. */
/* 27/12/2026 : ce qui se déplie à l'écran est écrit en entier ici. Un lien vers un écran sans version lisible sans JavaScript reste du texte. */
const carte = (c, i) => `<h3>${i + 1}. ${echapper(c.titre)}</h3><p>${echapper(c.resume)}</p>` + (c.detail || []).map(p => `<p>${echapper(p)}</p>`).join("")
  + (c.concret ? `<p><strong>Concrètement sur Repère :</strong> ${echapper(c.concret)}</p>` : "") + (c.pourquoi ? `<p><strong>Pourquoi ce refus :</strong> ${echapper(c.pourquoi)}</p>` : "")
  + (c.lien && c.lien.url.slice(1) in TEXTES ? `<p>${lien(c.lien.url, c.lien.texte)}</p>` : "");
export function textePublic(t) {
  const li = (l, b) => (l ? `<${b}>${l.map(x => `<li>${echapper(x)}</li>`).join("")}</${b}>` : "");
  return `<main><h1>${echapper(t.titre)}</h1>` + [t.phrase, t.exergue].filter(Boolean).map(p => `<p><strong>${echapper(p)}</strong></p>`).join("") + t.intro.map(p => `<p>${echapper(p)}</p>`).join("")
    + t.sections.map(s => `<h2>${echapper(s.titre)}</h2>` + (s.cartes || []).map(carte).join("") + li(s.puces, "ul") + li(s.numeros, "ol") + (s.paragraphes || []).map(p => `<p>${echapper(p)}</p>`).join("") + (s.liens || []).map(l => `<p>${lien(l.url, l.texte)}</p>`).join("")).join("")
    + (t.suite || []).map(l => `<p>${lien(l.url, l.texte)}</p>`).join("") + `<p>Texte mis à jour le ${echapper(dateFr(t.maj))}.</p>` + PIED;
}

/* LE HUB PRÉSIDENTIELLE 2027 : ses quatre parties à la suite, les dates prises dans elections-dates.json. */
export const datesDansTexte = t => t.replace(/\{(\w+)\}/g, (_, c) => { if (!DATES[c]) throw new Error(`date inconnue : ${c}`); return dateFr(DATES[c]); });
/* Les accolades de JSON ne ressemblent jamais à « {mot} » : le remplacement ne touche que le texte. */
export const hub2027 = () => { const h = JSON.parse(datesDansTexte(JSON.stringify(HUB))); return textePublic({ ...h, sections: h.parties.flatMap(p => p.sections) }); };

/* LES PRÉSIDENTIELLES DEPUIS 1965 : les mêmes phrases que l'écran, la décision liée sous chaque tour. */
export function presidentiellesPassees() {
  const phrase = phraseParticipation(PASSEES.tours);
  return `<main><h1>${echapper(PASSEES.titre)}</h1><p>${echapper(PASSEES.intro)}</p>${phrase ? `<p>${echapper(phrase)}</p>` : ""}<p>${echapper(PASSEES.mode)}</p>`
    + parAnnee(PASSEES.tours).map(a => `<h2>${a.annee}</h2><p>${echapper(participationAnnee(a.tours))}</p>` + a.tours.map(t => `<p><strong>${t.tour === 1 ? "1er tour" : "2nd tour"}</strong></p><ul>${faitsDuTour(t).map(f => `<li>${echapper(f)}</li>`).join("")}</ul><p>${lien(t.url, `Décision ${t.decision}`)}</p>`).join("")).join("")
    + `<p>${echapper(PASSEES.methode)}</p><p>Texte mis à jour le ${echapper(dateFr(PASSEES.releveLe))}.</p>` + PIED;
}

const lecteur = dist => f => { const c = join(dist, "data", f); if (!existsSync(c)) return null; try { return JSON.parse(readFileSync(c, "utf8")); } catch { return null; } };
export function contenusSansJs(dist, { maintenant = new Date() } = {}) {
  const lire = lecteur(dist), cat = lire("scrutins.json"), senateurs = lireSenateurs(lire).liste;
  return {
    "": accueil({ cat, maintenant }),
    "a-venir": calendrier({ agendaAN: lire("agenda-an.json"), cal: lire("calendrier-senat.json"), maintenant }),
    scrutins: parlement({ cat, senateurs, maintenant }),
    dictionnaire: dictionnaire({ maintenant }),
    "presidentielle-2027": hub2027(),
    "presidentielles-passees": presidentiellesPassees(),
    ...Object.fromEntries(Object.entries(TEXTES).map(([cle, t]) => [cle, textePublic(t)])),
  };
}
/* /senateurs et /senateur/<identifiant>. Une seule fiche illisible : aucune page (toutes ou aucune), et le Parlement donne le
   lien officiel. */
export function ecrireSenateurs(dist, { maintenant = new Date() } = {}) {
  const sen = lireSenateurs(lecteur(dist)), d = join(dist, "senateur");
  rmSync(d, { recursive: true, force: true }); rmSync(join(dist, "senateurs.html"), { force: true });
  if (!sen.liste.length) return 0;
  mkdirSync(d);
  for (const s of sen.liste) writeFileSync(join(d, `${s.mat}.html`), pageSeule(`${s.prenom} ${s.nom}`, `${s.prenom} ${s.nom}, au Sénat : groupe, circonscription, commissions, d'après les données ouvertes du Sénat.`, ficheSenateur(s, sen, maintenant)));
  writeFileSync(join(dist, "senateurs.html"), pageSeule("Les sénateurs en fonction", "La liste des sénateurs en fonction, par ordre alphabétique, d'après les données ouvertes du Sénat.", listeSenateurs(sen, maintenant)));
  return sen.liste.length;
}
