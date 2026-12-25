#!/usr/bin/env node
/* AIDES DE LA RÉGION ET CONSULTATIONS NATIONALES (Bloc 4, périmètres validés par le porteur le 25/12/2026).
 *
 * Usage : node scripts/collecte-aides-consultations.mjs ./data
 * Écrit data/aides-consultations.json : { v, genere_le, aides: { source, liste }, consultations: { source, liste } }.
 *
 * AIDES : les 7 aides de AIDES, et elles seules ; chacune relue à la main sur sa page le 25/12/2026. Le nom, l'adresse et la date de fin viennent
 *   du fichier de la Région ; « pour qui » est écrit ici, après relecture. Jamais un montant : il change, la Région fait foi. Une aide close, ou
 *   absente du fichier, quitte la liste et le journal le dit.
 * CONSULTATIONS : toutes celles que vie-publique.fr publie et qui sont ouvertes, titre officiel entier, par date de clôture. Aucun choix par
 *   sujet. Une seule exclusion, automatique : un titre qui nomme un territoire hors d'Île-de-France.
 * Une source en panne ou changée : sa partie reste celle de la veille si elle existe, sinon elle manque et l'écran le dit. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const AIDES = {
  119: "Bacheliers boursiers, mention très bien, qui étudient en Île-de-France",
  200: "Personnes sans le bac, inscrites au DAEU et domiciliées en Île-de-France",
  409: "Particuliers, petites entreprises et communes",
  507: "Occupants d'un logement individuel, sous conditions de revenus",
  619: "Demandeurs d'emploi en contrat de professionnalisation",
  715: "Élèves et étudiants des formations sanitaires et sociales ; la demande passe par l'organisme de formation",
  861: "Demandeurs d'emploi inscrits depuis au moins six mois ; la demande passe par l'organisme de formation",
};
const REGION = "https://data.iledefrance.fr/api/explore/v2.1/catalog/datasets/aides-appels-a-projets";
const VIEPUB = "https://www.data.gouv.fr/api/1/datasets/repertoire-des-debats-et-consultations-publics-vie-publique-fr/";
const VIEPUB_FLUX = "https://www.data.gouv.fr/api/1/datasets/r/9b67fc04-6f4e-48e0-85ae-4a85ca3341c5";

/* Hors d'Île-de-France : régions, départements et grandes villes, cherchés avec leur majuscule (« Ain », « Lot » et « Nord » sont aussi des mots). */
const AILLEURS = ("Ain Aisne Allier Ardèche Ardennes Ariège Aube Aude Aveyron Calvados Cantal Charente Cher Corrèze Corse Creuse Dordogne Doubs Drôme Eure Finistère Gard Garonne Gers Gironde Hérault "
  + "Indre Isère Jura Landes Loire Loiret Lot Lozère Manche Marne Mayenne Meurthe Meuse Morbihan Moselle Nièvre Nord Oise Orne Pas-de-Calais Pyrénées Rhin Rhône Sarthe Savoie Somme Tarn Var Vaucluse Vendée Vienne "
  + "Vosges Yonne Belfort Guadeloupe Martinique Guyane Réunion Mayotte Polynésie Calédonie Alsace Aquitaine Auvergne Bourgogne Bretagne Champagne Languedoc Limousin Lorraine Normandie Occitanie Picardie Provence "
  + "Marseille Lyon Toulouse Nice Nantes Strasbourg Montpellier Bordeaux Lille Rennes Reims Toulon Grenoble Dijon Angers Nîmes Brest Caen Rouen Ajaccio Bastia").split(" ");
export const horsIdf = titre => {
  const t = String(titre).normalize("NFC").replace(/Seine-et-Marne|Val-de-Marne|Val-d['’]Oise/g, ""), mots = new Set(t.split(/[^\p{L}]+/u));
  return AILLEURS.find(a => (a.includes("-") ? t.includes(a) : mots.has(a))) ?? null;
};

const ENTITES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "'", eacute: "é", egrave: "è", agrave: "à", ecirc: "ê", ccedil: "ç", laquo: "«", raquo: "»" };
const decoder = s => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (t, e) => (e[0] === "#" ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENTITES[e] ?? t));
/* Le flux échappe parfois deux fois ses balises. */
const brut = s => decoder(decoder(String(s ?? "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")));
const net = s => brut(s).replace(/<[^>]+>/g, " ").replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim();
/* Les dates de la Région sont en temps universel : « 2027-02-21T23:00:00+00:00 » est le 22 à Paris. */
export const jourParis = d => { const t = new Date(d); return Number.isNaN(+t) ? null : new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(t); };
const https = u => (/^https:\/\/[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(u) ? u : null);

export function lireAides(lignes, jour) {
  const liste = [], ecartees = [];
  for (const [ref, pour] of Object.entries(AIDES)) {
    const x = lignes.find(l => String(l.reference_administrative).replace(/\D/g, "") === ref);
    const nom = net(x?.nom_de_l_aide_de_la_demarche), url = https(String(x?.url_descriptif ?? "").trim().replace(/^http:/, "https:")), fin = x?.date_cloture ? jourParis(x.date_cloture) : null;
    if (!nom || !url) { ecartees.push(`${ref} : absente du fichier ou incomplète`); continue; }
    if (fin && fin < jour) { ecartees.push(`${ref} : close le ${fin}`); continue; }
    liste.push({ ref, nom, pour, fin, url });
  }
  return { liste: liste.sort((a, b) => a.nom.localeCompare(b.nom, "fr")), ecartees };
}

export function lireConsultations(xml, jour) {
  const liste = [], ecartees = [];
  const items = [...String(xml).matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => m[1]);
  for (const b of items) {
    const champ = k => (b.match(new RegExp(`<${k}[^>]*>([\\s\\S]*?)</${k}>`)) || [])[1];
    const t = brut(b), dates = [...t.matchAll(/datetime="([^"]+)"/g)].map(d => jourParis(d[1])), titre = net(champ("title")), organisme = net(champ("autorite-pilote"));
    const url = https(((t.match(/<a href="([^"]+)"/) || [])[1] ?? "").replace(/^http:/, "https:")) ?? https(net(champ("link")));
    const fin = dates[1] ?? null;
    if (!titre || !organisme || !url || !fin) { ecartees.push(`incomplète : ${titre.slice(0, 60)}`); continue; }
    if (fin < jour || (dates[0] && dates[0] > jour)) continue;
    const ou = horsIdf(titre); if (ou) { ecartees.push(`hors Île-de-France (${ou}) : ${titre.slice(0, 60)}`); continue; }
    liste.push({ titre, organisme, fin, url });
  }
  return { lus: items.length, liste: liste.sort((a, b) => a.fin.localeCompare(b.fin) || a.titre.localeCompare(b.titre, "fr")), ecartees };
}

async function principal(sortie) {
  const lire = async u => { const r = await fetch(u, { headers: { "user-agent": "Repere/collecte (application civique)" }, signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`HTTP ${r.status} : ${u}`); return r; };
  const cible = path.join(sortie, "aides-consultations.json"), jour = jourParis(new Date()), avant = fs.existsSync(cible) ? JSON.parse(fs.readFileSync(cible, "utf8")) : {};
  const out = { v: 1, genere_le: jour, aides: avant.aides ?? null, consultations: avant.consultations ?? null }, pannes = [];
  try {
    const m = (await (await lire(REGION)).json()).metas?.default ?? {};
    if (!/licence ouverte/i.test(m.license || "")) throw new Error(`licence inattendue : ${m.license}`);
    const r = lireAides(await (await lire(REGION + "/exports/json")).json(), jour);
    if (!r.liste.length) throw new Error("aucune des aides attendues dans le fichier");
    out.aides = { source: { producteur: "Région Île-de-France", licence: "Licence Ouverte 2.0", url: "https://data.iledefrance.fr/explore/dataset/aides-appels-a-projets/", maj: jourParis(m.modified), releve_le: jour }, liste: r.liste };
    console.log(`aides de la Région : ${r.liste.length} publiées sur ${Object.keys(AIDES).length}`); for (const e of r.ecartees) console.log("::notice title=aides Région::" + e);
  } catch (e) { pannes.push("aides de la Région : " + e.message); }
  try {
    const d = await (await lire(VIEPUB)).json();
    if (!["lov2", "fr-lo"].includes(d.license)) throw new Error(`licence inattendue : ${d.license}`);
    const r = lireConsultations(await (await lire(VIEPUB_FLUX)).text(), jour);
    if (r.lus < 5) throw new Error(`${r.lus} consultations lues, 5 au moins attendues`);
    out.consultations = { source: { producteur: "vie-publique.fr (DILA)", licence: "Licence Ouverte", url: "https://www.vie-publique.fr/consultations", maj: String(d.last_update).slice(0, 10), releve_le: jour }, liste: r.liste };
    console.log(`consultations : ${r.liste.length} ouvertes sur ${r.lus} lues`); for (const e of r.ecartees) console.log("::notice title=consultations::" + e);
  } catch (e) { pannes.push("consultations : " + e.message); }
  if (!out.aides && !out.consultations) throw new Error(pannes.join(" ; ") + " ; rien n'est écrit");
  fs.writeFileSync(cible, JSON.stringify(out));
  if (pannes.length) throw new Error(pannes.join(" ; ") + " ; l'autre partie est écrite");
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) principal(process.argv[2] || "./data").catch(e => { console.error(e.message); process.exit(1); });
