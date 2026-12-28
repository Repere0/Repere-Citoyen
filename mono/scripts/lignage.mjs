#!/usr/bin/env node
/* D'OÙ VIENT CHAQUE FAMILLE DE DONNÉES (porteur, 28/12/2026). Écrit data/_lineage.json À CÔTÉ des données, sans toucher à aucun
 * fichier : source, date du relevé, script et son empreinte, licence, empreinte des fichiers, nombre de lignes.
 * L'empreinte de CHAQUE fichier est déjà dans empreintes.json ; ici, une empreinte par famille, calculée sur la liste triée.
 *
 * ANOMALIES : le nombre de lignes du jour est comparé à la moyenne des relevés des 7 jours précédents (3 relevés au moins,
 * sinon rien n'est dit). Chute de plus de 50 % ou hausse de plus de 200 % : signalée ici, dans le bilan du run et sur l'écran
 * « Sources ». Rien n'est bloqué : une chute peut être vraie (l'agenda pendant les vacances du Parlement).
 * La moyenne glisse : après quelques jours au nouveau niveau, l'écart rentre dans les seuils et le signal s'éteint seul.
 * L'historique est porté par ce fichier : la version publiée la veille est relue, contrôlée par le manifeste de Git.
 * Usage : node scripts/lignage.mjs ./data [AAAA-MM-JJ] */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { REGISTRE, etatDonnees } from "./etat-donnees.mjs";
import { sha256 } from "./empreintes.mjs";

export const NOM = "_lineage.json", FENETRE = 7, RELEVES_MIN = 3, CHUTE = -0.5, HAUSSE = 2;
const PUBLIEE = "https://repereapp.netlify.app/data/" + NOM, GARDES = 14;

const n = x => (Array.isArray(x) ? x.length : x && typeof x === "object" ? Object.keys(x).length : 0);
const somme = (l, f) => l.reduce((a, x) => a + f(x), 0);
const un = (f, cle) => ({ unite: cle[1], compter: ({ lire }) => n(lire(f)[cle[0]]) });
const dep = (unite, f) => ({ unite, compter: ({ lire, lister }) => somme(lister("departments/"), c => { const d = lire(c); return f(d, Object.values(d.communes || {})); }) });
/* Aucun fichier : le compte est inconnu (null), jamais zéro. */
const dossier = (prefixe, unite, f) => ({ unite, compter: ({ lire, lister }) => { const l = lister(prefixe); if (!l.length) throw new Error("aucun fichier"); return somme(l, c => f(lire(c), c)); } });
const EXTRAIRE = "mono/scripts/extract-html.js", COLLECTE = "outils/collecte.py";

/* Une entrée par famille du registre : les scripts qui l'écrivent, et ce qu'on y compte. Une famille sans entrée fait échouer un test. */
export const LIGNES = {
  maires: { scripts: ["outils/rne.py", EXTRAIRE], ...dep("maires", (_, cs) => cs.filter(c => c.maire).length) },
  "elus-locaux": { scripts: ["outils/rne_elus.py", EXTRAIRE], unite: "élus départementaux et régionaux, et délégués intercommunaux par commune",
    compter: o => dep("", (d, cs) => n(d.conseil_departemental) + somme(cs, c => n(c.agglo?.delegues))).compter(o) + dossier("elus-regions/", "", d => n(d.elus)).compter(o) },
  comptes: { scripts: ["outils/ofgl.py", EXTRAIRE], ...dep("exercices de communes et de départements", (d, cs) => somme(cs, c => n(c.comptes)) + n(d.comptes_departement)) },
  projets: { scripts: ["outils/projets_etat.py", EXTRAIRE], ...dossier("projets/", "projets", d => somme(Object.values(d.communes || {}), n)) },
  communes: { scripts: ["outils/noms_communes.py", "outils/mono_donnees.py", EXTRAIRE], ...un("communes-beta.json", ["communes", "communes d'Île-de-France"]) },
  "codes-postaux": { scripts: ["mono/scripts/collecte-codes-postaux.mjs"], ...un("codes-postaux.json", ["codes", "codes postaux"]) },
  circonscriptions: { scripts: [COLLECTE, "outils/circos.py", "outils/circos_injecter.py", EXTRAIRE], ...dep("communes rattachées", (_, cs) => cs.filter(c => c.circo).length) },
  paris: { scripts: ["mono/scripts/collecte-paris-arrondissements.mjs"], unite: "arrondissements, maires et conseillers",
    compter: ({ lire }) => { const p = lire("paris-arrondissements.json"); return n(p.circonscriptions?.par_arrondissement) + n(p.maires?.par_arrondissement) + somme(Object.values(p.conseils?.par_unite || {}), n); } },
  "paris-budgets": { scripts: ["mono/scripts/collecte-paris-budgets.mjs"], ...un("paris-budgets.json", ["unites", "arrondissements ou secteurs"]) },
  mairies: { scripts: ["mono/scripts/collecte-sites-mairies.mjs"], ...un("mairies-idf.json", ["communes", "communes avec un site"]) },
  deliberations: { scripts: ["mono/scripts/collecte-deliberations.mjs"], ...dossier("deliberations/", "délibérations", d => n(d.decisions)) },
  chomage: { scripts: ["mono/scripts/collecte-insee.mjs"], ...un("insee-idf.json", ["communes", "communes"]) },
  deputes: { scripts: [COLLECTE, "outils/mono_donnees.py", EXTRAIRE], ...un("deputes.json", ["deputes", "députés"]) },
  groupes: { scripts: ["mono/scripts/collecte-groupes.mjs"], ...un("deputes-groupes.json", ["groupes", "députés"]) },
  "rapports-deputes": { scripts: ["mono/scripts/rapports-deputes.mjs"], ...un("rapports-deputes.json", ["rapports", "rapports"]) },
  hemicycle: { scripts: ["mono/scripts/collecte-hemicycle.mjs"], ...un("hemicycle-plan.json", ["sieges", "sièges"]) },
  scrutins: { scripts: [COLLECTE, "mono/scripts/scrutins-details.mjs", "mono/scripts/scrutins-solennels.mjs", EXTRAIRE], ...dossier("scrutins-details/", "scrutins", d => n(d.scrutins)) },
  "questions-gouvernement": { scripts: [COLLECTE, "mono/scripts/scrutins-details.mjs"], ...dossier("questions-gouvernement/", "questions", d => n(d.questions)) },
  "questions-ecrites": { scripts: [COLLECTE, "mono/scripts/collecte-questions-ecrites.mjs"], ...dossier("questions-ecrites/", "questions", d => n(d.questions)) },
  "agenda-an": { scripts: ["mono/scripts/agenda-an.mjs", "outils/agenda_an.py"], ...un("agenda-an.json", ["evenements", "événements"]) },
  "agenda-senat": { scripts: ["mono/scripts/calendrier-senat.mjs"], ...un("calendrier-senat.json", ["evenements", "événements"]) },
  senateurs: { scripts: ["mono/scripts/collecte-senat.mjs"], ...un("senateurs.json", ["senateurs", "sénateurs"]) },
  hatvp: { scripts: ["mono/scripts/collecte-hatvp.mjs"], unite: "adresses de page", compter: ({ lire }) => { const h = lire("hatvp.json"); return n(h.deputes) + n(h.senateurs); } },
  "travaux-senat": { scripts: ["mono/scripts/collecte-senat-travaux.mjs"], ...dossier("senat/travaux/", "travaux", (d, c) => (c.endsWith("/index.json") ? 0 : n(d.entrees))) },
  photos: { scripts: ["mono/scripts/collecte-photos-elus.mjs"], unite: "photos",
    compter: o => dossier("photos-elus/", "", d => n(d.photos)).compter(o) + o.lister("senat/photos/").filter(c => !c.endsWith("/index.json")).length + somme(o.lister("presidentielle-2027/photos.json"), c => n(o.lire(c).photos)) },
  demarches: { scripts: ["mono/scripts/collecte-demarches.mjs"], ...un("demarches-etat.json", ["demarches", "démarches"]) },
  "rapports-publics": { scripts: ["mono/scripts/collecte-rapports-publics.mjs"], ...dossier("rapports-publics/", "rapports", d => n(d.entrees)) },
  "aides-consultations": { scripts: ["mono/scripts/collecte-aides-consultations.mjs"], unite: "aides et consultations",
    compter: ({ lire }) => { const a = lire("aides-consultations.json"); return n(a.aides?.liste) + n(a.consultations?.liste); } },
  "sites-etat": { scripts: ["mono/scripts/collecte-sites-etat.mjs"], ...un("sites-etat.json", ["sites", "sites"]) },
};

const fenetre = (historique, aujourdhui) => (historique || []).filter(([j]) => { const e = (Date.parse(aujourdhui) - Date.parse(j)) / 864e5; return e >= 1 && e <= FENETRE; });
/* `historique` : [[jour, lignes], …]. Rend la phrase, ou null. */
export function anomalie(lignes, historique, aujourdhui) {
  const avant = fenetre(historique, aujourdhui);
  if (avant.length < RELEVES_MIN) return null;
  /* Fichiers disparus ou illisibles alors que la famille avait des lignes : c'est la plus forte des chutes, dite sans inventer un zéro. */
  if (!Number.isFinite(lignes)) return avant.some(([, x]) => x > 0) ? "aucune ligne lisible aujourd'hui, alors que la famille en avait les jours précédents" : null;
  const moyenne = somme(avant, ([, x]) => x) / avant.length;
  if (!moyenne) return null;
  const ecart = (lignes - moyenne) / moyenne, pc = Math.round(Math.abs(ecart) * 100);
  return ecart < CHUTE ? `volume en chute de ${pc} % sur ${FENETRE} jours` : ecart > HAUSSE ? `volume en hausse de ${pc} % sur ${FENETRE} jours` : null;
}

export function lignage({ lire, lister, empreinte, version, etat, precedent = null, aujourdhui, maintenant, commit = null }) {
  const familles = {};
  for (const r of REGISTRE) {
    const f = etat.familles.find(x => x.cle === r.cle), d = LIGNES[r.cle];
    const fichiers = [...new Set(r.ou.length ? r.ou.flatMap(lister) : lister("departments/"))].sort();
    const passe = (precedent?.familles?.[r.cle]?.historique || []).filter(([j]) => j < aujourdhui);
    if (!fichiers.length && !passe.length) continue;   /* jamais publiée : rien à dire ; disparue : elle reste, avec son historique */
    let lignes = null; if (fichiers.length) try { lignes = d.compter({ lire, lister }); } catch { /* un fichier manque ou a changé de forme : compte inconnu, écrit null */ }
    familles[r.cle] = {
      source_url: f.url, producteur: f.producteur, licence: f.licence, collected_at: f.releve, source_maj: f.source,
      scripts: d.scripts.map(s => ({ nom: s, version: version(s) })),
      fichiers: fichiers.length, checksum: !fichiers.length ? null : createHash("sha256").update(fichiers.map(c => `${c} ${empreinte(c)}\n`).join("")).digest("hex"),
      row_count: lignes, unite: d.unite, anomalie: anomalie(lignes, passe, aujourdhui),
      historique: [...passe, ...(lignes === null ? [] : [[aujourdhui, lignes]])].slice(-GARDES),
    };
  }
  return { v: 1, genere_le: aujourdhui, genere_a: maintenant, commit, algorithme: "sha256", familles };
}

export function resume(l) {
  const L = Object.entries(l.familles), a = L.filter(([, f]) => f.anomalie), suivies = L.filter(([, f]) => fenetre(f.historique, l.genere_le).length >= RELEVES_MIN).length;
  const nom = c => REGISTRE.find(r => r.cle === c).nom;
  return [`### Volumes : ${a.length} anomalie${a.length > 1 ? "s" : ""} (${suivies} familles sur ${L.length} ont assez de relevés pour être comparées)`, "",
    "| Famille | Lignes | Ce qui est compté | Anomalie |", "|---|---|---|---|",
    ...L.map(([c, f]) => `| ${nom(c)} | ${f.row_count ?? "non compté"} | ${f.unite} | ${f.anomalie || ""} |`)].join("\n");
}

/* Seulement la version que le manifeste de Git connaît. Rien de publié encore, ou réseau muet : l'historique repart, et se dit. */
export async function versionPrecedente({ manifeste, lire }) {
  const attendu = manifeste?.fichiers?.[NOM];
  if (!attendu) throw new Error("aucune version précédente au manifeste");
  const b = await lire();
  if (sha256(b) !== attendu) throw new Error("la version publiée diffère du manifeste de Git");
  return JSON.parse(b.toString());
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const d = process.argv[2] || "./data", racine = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const aujourdhui = process.argv[3] || new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const json = f => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
  const tous = fs.readdirSync(d, { recursive: true }).map(c => String(c).split(path.sep).join("/")).filter(c => c.endsWith(".json") && c !== NOM).sort();
  const lister = p => tous.filter(c => (p.endsWith("/") ? c.startsWith(p) : c === p));
  const lire = f => JSON.parse(fs.readFileSync(path.join(d, f), "utf8"));
  let precedent = null;
  try {
    precedent = await versionPrecedente({ manifeste: json(path.join(racine, "data/empreintes-publication.json")),
      lire: async () => { const r = await fetch(PUBLIEE, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return Buffer.from(await r.arrayBuffer()); } });
  } catch (e) { console.log(`::notice title=Volumes::historique non repris (${e.message}) : les comparaisons repartent d'aujourd'hui`); }
  const l = lignage({ lire, lister, precedent, aujourdhui, maintenant: new Date().toISOString(), commit: process.env.GITHUB_SHA || null,
    empreinte: f => sha256(fs.readFileSync(path.join(d, f))), version: s => sha256(fs.readFileSync(path.join(racine, s))).slice(0, 12),
    etat: etatDonnees({ lire, volume: () => ({ fichiers: 0, octets: 0 }), journal: json(path.join(racine, "data/journal_collecte.json")), aujourdhui }) });
  fs.writeFileSync(path.join(d, NOM), JSON.stringify(l));
  const t = resume(l); console.log(t);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${t}\n`);
  for (const [c, f] of Object.entries(l.familles)) if (f.anomalie) console.log(`::warning title=Volume inhabituel::${REGISTRE.find(r => r.cle === c).nom} : ${f.anomalie}`);
}
