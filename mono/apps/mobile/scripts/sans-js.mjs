/* DES PAGES LISIBLES SANS JAVASCRIPT (ADR 0031, porteur, 23/12/2026 : « oui pour Calendrier seul d'abord »).
 *
 * Écrites à la CONSTRUCTION, dans la balise <noscript> de la page d'un écran (scripts/seo.mjs) : aucun serveur (invariant 1),
 * et aucune adresse nouvelle, donc aucune commune dans une adresse (invariant 2). Avec JavaScript, rien ne change : le
 * navigateur n'affiche pas <noscript>, et l'application lit les données du jour comme avant.
 *
 * INVARIANT 9 : une page écrite ne sait pas quel jour on la lit. Elle dit donc QUAND elle a été écrite, qu'elle ne se met pas
 * à jour seule, et la date du relevé de chaque agenda. Elle ne dit jamais « aujourd'hui » ni « à jour ».
 * Mêmes phrases et mêmes calculs que l'écran, par @repere/core. */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { jourParis, minuteParis, rendezVous } from "../../../packages/core/src/aujourdhui.js";
import { phraseAgendaAncien, regrouperParJour, titreEnClair } from "../../../packages/core/src/calendrier.js";
import { dateFr, heureFr, jourFr } from "../../../packages/core/src/format.js";

export const echapper = s => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const lien = (url, texte) => (/^https:\/\//.test(String(url || "")) ? `<a href="${echapper(url)}" rel="noopener">${echapper(texte)}</a>` : echapper(texte));
const majuscule = t => t.charAt(0).toUpperCase() + t.slice(1);
const insecable = t => t.replace(/ /g, "\u00a0");

/* La page de l'application est fixe et sombre (scripts/pwa.mjs) : ici on lit et on défile comme sur une page ordinaire. */
const STYLE = "<style>#ouverture,#root{display:none!important}html,body{position:static!important;height:auto!important;overflow:visible!important;overscroll-behavior:auto!important}"
  + "body{margin:0;background:#09090B;color:#FAFAFA;font:16px/1.5 system-ui,sans-serif}main{max-width:720px;margin:0 auto;padding:24px 16px 64px;overflow-wrap:anywhere}"
  + "h1{font-size:28px;line-height:1.2}h2{font-size:20px;margin:32px 0 8px}ul{list-style:none;margin:0;padding:0}li{padding:12px 0;border-top:1px solid #3F3F46}"
  + "main p{margin:8px 0}main small{display:block;font-size:14px;color:#A1A1AA}main a{color:inherit;display:inline-block;padding:12px 0}main a:focus-visible{outline:3px solid #FAFAFA;outline-offset:2px}</style>";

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
  const ecritLe = minuteParis(maintenant);
  const rdv = g => {
    const clair = titreEnClair(g.titre), n = g.points?.length || 0;
    return `<li><strong>${echapper(heures(g))}</strong> · ${echapper([g.institution, g.categorie, g.lieu].filter(Boolean).join(" · "))}`
      + (clair ? `<p>${echapper(clair)}</p><small>${echapper(g.titre)}</small>` : `<p>${echapper(g.titre)}</p>`)
      + (n ? `<small>${n} ${n > 1 ? "autres points" : "autre point"} à l'ordre du jour, sur l'agenda officiel.</small>` : "") + "</li>";
  };
  const vide = recus.length ? "<p>Aucun rendez-vous publié pour les quatorze jours qui suivent cette date.</p>" : "";
  return `<main><h1>Le calendrier du Parlement</h1>`
    + `<p>Page écrite le ${echapper(jourFr(ecritLe))} à ${echapper(insecable(heureFr(ecritLe)))}, heure de Paris. Elle ne se met pas à jour toute seule : un rendez-vous a pu changer depuis.</p>`
    + (jours.map(j => `<h2>${echapper(majuscule(jourFr(j)))}</h2><ul>${groupes.filter(g => g.jour === j).map(rdv).join("")}</ul>`).join("") || vide)
    + `<h2>Sources</h2>` + AGENDAS.map(([inst, cle, de, officiel]) => {
      const s = lus[cle]?.source || {};
      if (!Array.isArray(lus[cle]?.evenements)) return `<p>L'agenda ${de} n'était pas disponible quand cette page a été écrite. ${lien(officiel, `Voir l'agenda officiel ${de}`)}</p>`;
      const ancien = phraseAgendaAncien(inst, s.releve_le, maintenant);
      return `<p>${echapper(s.producteur_affiche || s.producteur || inst)}, licence : ${echapper(s.licence || "non précisée")}, relevé par Repère le ${echapper(s.releve_le ? dateFr(s.releve_le) : "(date non écrite)")}. ${ancien ? echapper(ancien) + " " : ""}`
        + `${lien(s.url || officiel, `Voir l'agenda officiel ${de}`)}</p>`;
    }).join("")
    + `<p>Sous réserve de modification : l'agenda peut changer, le site officiel fait foi.</p>`
    + `<p>Repère a besoin de JavaScript pour afficher votre commune, les votes et les budgets. Activez-le dans les réglages de votre navigateur, puis rechargez la page.</p></main>`;
}

/* Remplace le message « Repère a besoin de JavaScript » par le contenu. Balise introuvable : erreur, on ne publie pas une page
   qu'on croit lisible. */
export function avecSansJs(html, contenu) {
  if (!/<noscript>[\s\S]*?<\/noscript>/.test(html)) throw new Error("sans-js : balise <noscript> introuvable");
  return html.replace(/<noscript>[\s\S]*?<\/noscript>/, () => `<noscript>${STYLE}${contenu}</noscript>`);
}

/* Les écrans qui ont une version lisible sans JavaScript. Un fichier absent se dit dans la page ; il n'arrête pas la construction. */
export function contenusSansJs(dist, { maintenant = new Date() } = {}) {
  const lire = f => { const c = join(dist, "data", f); if (!existsSync(c)) return null; try { return JSON.parse(readFileSync(c, "utf8")); } catch { return null; } };
  return { "a-venir": calendrier({ agendaAN: lire("agenda-an.json"), cal: lire("calendrier-senat.json"), maintenant }) };
}
