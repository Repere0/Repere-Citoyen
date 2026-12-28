#!/usr/bin/env node
/* L'ÉTAT DE CHAQUE FAMILLE DE DONNÉES, PUBLIÉ ET SURVEILLÉ (porteur, 24/12/2026, P0).
 *
 * Écrit data/etat-donnees.json : producteur, licence, date de la source, date du relevé, délai admis, volume, statut. L'écran
 * « Sources » le montre ; un tiers peut lire le fichier. Une famille « bloquée » donne un avertissement dans le journal et le
 * code de sortie 3 (outils/pipeline.sh l'écrit dans le bilan). La publication n'est jamais arrêtée : une donnée ancienne mais
 * datée reste publiée.
 *
 * `delai` : jours admis depuis le dernier relevé réussi. `delai_source` : rythme du producteur, quand il est connu.
 * Usage : node scripts/etat-donnees.mjs ./data [AAAA-MM-JJ] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { statutFamille } from "../packages/core/src/etat-donnees.js";
import { dateFr } from "../packages/core/src/format.js";

const index = cle => ({ index: cle });
const fichier = f => ({ fichier: f });
export const REGISTRE = [
  { cle: "maires", nom: "Maires et adjoints", de: index("elus"), delai: 7, delai_source: 120, ou: [] },
  { cle: "elus-locaux", nom: "Intercommunalités, départements, régions : les élus", de: index("elus"), delai: 7, delai_source: 120, ou: ["elus-regions/"] },
  { cle: "comptes", nom: "Comptes des collectivités", de: index("comptes"), delai: 7, delai_source: 400, ou: ["departments/", "comptes-regions.json", "agregats-regionaux.json"] },
  { cle: "projets", nom: "Projets aidés par l'État", de: index("projets"), delai: 7, delai_source: 400, ou: ["projets/"] },
  { cle: "communes", nom: "Noms et découpage des communes", de: index("communes"), delai: 14, ou: ["communes-beta.json", "decoupage-idf.json"] },
  { cle: "codes-postaux", nom: "Codes postaux", de: fichier("codes-postaux.json"), delai: 45, ou: ["codes-postaux.json"] },
  { cle: "circonscriptions", nom: "Circonscriptions législatives", de: index("circonscriptions"), delai: 30, ou: [] },
  { cle: "paris", nom: "Paris par arrondissement", de: fichier("paris-arrondissements.json"), delai: 14, ou: ["paris-arrondissements.json"] },
  { cle: "paris-budgets", nom: "Budgets d'arrondissement (Paris)", de: fichier("paris-budgets.json"), delai: 14, ou: ["paris-budgets.json"] },
  { cle: "mairies", nom: "Sites des mairies", de: fichier("mairies-idf.json"), delai: 45, ou: ["mairies-idf.json"] },
  { cle: "deliberations", nom: "Délibérations", de: fichier("deliberations/meta.json"), delai: 14, sources_multiples: true, ou: ["deliberations/"] },
  { cle: "chomage", nom: "Chômage au sens du recensement", de: fichier("insee-idf.json"), delai: 45, ou: ["insee-idf.json"] },
  { cle: "deputes", nom: "Députés", de: index("deputes"), delai: 7, ou: ["deputes.json"] },
  { cle: "groupes", nom: "Groupes politiques des députés", de: fichier("deputes-groupes.json"), delai: 7, ou: ["deputes-groupes.json"] },
  { cle: "rapports-deputes", nom: "Rapports des députés", de: fichier("rapports-deputes.json"), delai: 7, ou: ["rapports-deputes.json"] },
  { cle: "hemicycle", nom: "Plan de l'hémicycle", de: fichier("hemicycle-plan.json"), delai: 14, ou: ["hemicycle-plan.json"] },
  { cle: "scrutins", nom: "Votes de l'Assemblée", de: index("scrutins"), delai: 3, ou: ["scrutins.json", "scrutins/", "scrutins-index.json", "scrutins-details/", "scrutins-tranches/", "scrutins-solennels.json", "scrutins-solennels-recents.json"] },
  { cle: "questions-gouvernement", nom: "Questions au Gouvernement", de: fichier("questions-gouvernement-index.json"), delai: 7, ou: ["questions-gouvernement-index.json", "questions-gouvernement/"] },
  { cle: "questions-ecrites", nom: "Questions écrites", de: fichier("questions-ecrites-index.json"), delai: 7, ou: ["questions-ecrites-index.json", "questions-ecrites/", "questions-ecrites-tranches/", "questions-recentes/"] },
  { cle: "agenda-an", nom: "Agenda de l'Assemblée", de: fichier("agenda-an.json"), delai: 3, ou: ["agenda-an.json"] },
  { cle: "agenda-senat", nom: "Agenda du Sénat", de: fichier("calendrier-senat.json"), delai: 3, ou: ["calendrier-senat.json"] },
  { cle: "senateurs", nom: "Sénateurs", de: fichier("senateurs.json"), delai: 7, ou: ["senateurs.json"] },
  { cle: "travaux-senat", nom: "Travaux du Sénat", de: fichier("senat/travaux/index.json"), delai: 7, ou: ["senat/travaux/", "senat/senateurs/"] },
  { cle: "photos", nom: "Photos des élus", de: fichier("photos-elus/77.json"), delai: 45, ou: ["photos-elus/", "senat/photos/", "presidentielle-2027/photos.json"] },
  { cle: "demarches", nom: "Démarches de l'État", de: fichier("demarches-etat.json"), delai: 14, ou: ["demarches-etat.json"] },
  { cle: "hatvp", nom: "Pages HATVP", de: fichier("hatvp.json"), delai: 7, ou: ["hatvp.json"] },
  { cle: "rapports-publics", nom: "Rapports publics", de: fichier("rapports-publics/index.json"), delai: 7, ou: ["rapports-publics/index.json", "rapports-publics/"] },
  { cle: "aides-consultations", nom: "Aides de la Région et consultations", de: fichier("aides-consultations.json"), delai: 7, ou: ["aides-consultations.json"] },
  { cle: "sites-etat", nom: "Sites de l'État", de: fichier("sites-etat.json"), delai: 14, ou: ["sites-etat.json"] },
];
/* Servis, mais sans délai de collecte : la raison est écrite. Un fichier servi qui n'est ni ici ni au registre fait échouer un test. */
export const SANS_DELAI = {
  "index.json": "sommaire des autres familles", "empreintes.json": "contrôle technique des fichiers", "etat-donnees.json": "ce tableau",
  "_lineage.json": "provenance de chaque famille, écrite par scripts/lignage.mjs",
  "publication.json": "heure de la dernière collecte, écrite à la mise en ligne",
  "couverture-idf.json": "refait à chaque publication à partir des autres familles",
  "evenements.json": "fil éditorial, relu à la main", "resumes-clairs.json": "textes relus à la main",
  "presidentielle-2027/": "relevé et relu à la main, chaque fait porte sa date",
  "actuelles-rss.json": "flux des mairies, publication éteinte par défaut",
};

const jourDe = d => {
  if (!d) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(String(d))) return String(d).slice(0, 10);
  const t = new Date(d); return Number.isNaN(+t) ? null : t.toISOString().slice(0, 10);
};
const JOURNAL = { circonscriptions: "circos_min", deputes: "organes_an", scrutins: "scrutins_an" };

/* `lire(fichier)` rend l'objet, ou lève ENOENT. `volume(prefixes)` rend { fichiers, octets }. */
/* `schemas` : { famille: { raison, releve } }, les familles refusées par valider-donnees.mjs et reprises de la publication précédente. */
export function etatDonnees({ lire, volume, journal = null, anomalies = {}, aujourdhui, schemas = {} }) {
  const essayer = f => { try { return { o: lire(f) }; } catch (e) { return { erreur: e.code === "ENOENT" ? "absente de cette publication" : "fichier illisible" }; } };
  const ix = essayer("index.json");
  const familles = REGISTRE.map(({ cle, nom, de, delai, delai_source = null, sources_multiples, ou }) => {
    const base = { cle, nom, delai, delai_source, sources_multiples, volume: volume(ou), ...(anomalies[cle] ? { anomalie: anomalies[cle] } : {}) };
    const lu = de.index ? { o: ix.o?.sources?.[de.index] || null, erreur: ix.erreur || (ix.o?.sources?.[de.index] ? null : "absente de cette publication") } : essayer(de.fichier);
    if (lu.erreur || !lu.o) return { ...base, producteur: null, licence: null, url: null, source: null, releve: null, absente: lu.erreur || "fichier vide" };
    const o = lu.o;
    let s = de.index ? o : [].concat(o.source || Object.values(o.sources || {}), o.circonscriptions?.source || [], o.maires?.source || [], o.aides?.source || [], o.consultations?.source || []).find(x => x && typeof x === "object") || {};
    const f = { ...base, producteur: s.producteur_affiche || s.producteur || null, licence: s.licence || null, url: s.url || s.page || null,
      source: jourDe(s.maj || s.modifie || s.mis_a_jour_le), releve: jourDe(s.releve_le || (de.index ? null : o.releve_le || o.genere_le || o.maj)) };
    if (cle === "paris-budgets" && o.exercice < Number(aujourdhui.slice(0, 4))) f.partiels = [`dernier budget voté en données ouvertes : ${o.exercice}`];
    if (cle === "maires") { f.source = jourDe(s.maires_maj); f.releve = jourDe(s.maires_releves_le); }
    if (cle === "elus-locaux") {
      const L = s.locaux || {};
      f.source = jourDe([L.intercos_maj, L.departements_maj, L.regions_maj].filter(Boolean).sort()[0]); f.releve = jourDe(L.releve_le);
      /* Un département de la bêta resté sur l'ancienne version bloque : c'est le cas de l'Essonne, vu le 23/12/2026. */
      f.bloquants = Object.entries(L.departements_gardes || {}).map(([d, g]) => `${g?.nom || d} : version du ${dateFr(jourDe(s.maj))} gardée`);
      f.partiels = [...(L.departements_gardes_ailleurs ? [`${L.departements_gardes_ailleurs} départements hors Île-de-France sur la version du ${dateFr(jourDe(s.maj))}`] : []),
        ...Object.keys(L.regions_gardees || {}).map(r => `région ${r} : version du ${dateFr(jourDe(s.maj))} gardée`)];
    }
    /* Relevé écrit par le journal de collecte quand le fichier ne le porte pas : seulement si le téléchargement a réussi. */
    if (!f.releve && JOURNAL[cle]) { const j = (journal?.sources || []).find(x => x.cle === JOURNAL[cle]); if (j?.ok) f.releve = jourDe(journal.execute_le); }
    if (schemas[cle]) {
      f.schema_fail = true;
      f.partiels = [...(f.partiels || []), `format inattendu à la dernière collecte : version ${schemas[cle].releve ? `du ${dateFr(jourDe(schemas[cle].releve))}` : "précédente"} gardée`];
    }
    return f;
  }).map(f => ({ ...f, ...statutFamille(f, aujourdhui) }));
  return { v: 1, genere_le: aujourdhui, familles };
}

export function resume(e) {
  const n = s => e.familles.filter(f => f.statut === s).length;
  return [`### État des données (${e.genere_le}) : ${n("ok")} à temps, ${n("dégradé")} dégradées, ${n("bloqué")} bloquées`, "",
    "| Famille | Statut | Source | Relevé | Délai (jours) | Raisons |", "|---|---|---|---|---|---|",
    ...e.familles.map(f => `| ${f.nom} | ${f.statut} | ${f.source || "non publiée"} | ${f.releve || "?"} | ${f.delai} | ${[...f.raisons, ...(f.anomalie ? [`anomalie : ${f.anomalie}`] : [])].join(" ; ")} |`)].join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const d = process.argv[2] || "./data", ici = path.dirname(fileURLToPath(import.meta.url));
  const aujourdhui = process.argv[3] || new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const tous = []; const parcourir = r => { for (const x of fs.readdirSync(path.join(d, r), { withFileTypes: true })) { const c = r ? `${r}/${x.name}` : x.name; if (x.isDirectory()) parcourir(c); else if (c.endsWith(".json")) tous.push([c, fs.statSync(path.join(d, c)).size]); } }; parcourir("");
  const volume = ou => tous.filter(([c]) => ou.some(p => (p.endsWith("/") ? c.startsWith(p) : c === p))).reduce((a, [, n]) => ({ fichiers: a.fichiers + 1, octets: a.octets + n }), { fichiers: 0, octets: 0 });
  let journal = null; try { journal = JSON.parse(fs.readFileSync(path.join(ici, "../../data/journal_collecte.json"), "utf8")); } catch { /* sans journal : la date manque et se dit */ }
  let schemas = {}; try { schemas = JSON.parse(fs.readFileSync(process.env.REPERE_SCHEMAS, "utf8")); } catch { /* aucun contrôle lancé avant : rien à signaler */ }
  /* Les anomalies de volume, seulement si le fichier de provenance est du jour. */
  let anomalies = {}; try { const l = JSON.parse(fs.readFileSync(path.join(d, "_lineage.json"), "utf8")); if (l.genere_le === aujourdhui) anomalies = Object.fromEntries(Object.entries(l.familles).map(([c, f]) => [c, f.anomalie])); } catch { /* sans lui : aucun signal */ }
  const e = etatDonnees({ schemas, lire: f => JSON.parse(fs.readFileSync(path.join(d, f), "utf8")), volume, journal, anomalies, aujourdhui });
  fs.writeFileSync(path.join(d, "etat-donnees.json"), JSON.stringify(e));
  const t = resume(e); console.log(t);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${t}\n`);
  const bloquees = e.familles.filter(f => f.statut === "bloqué");
  for (const f of bloquees) console.log(`::warning title=Donnée en retard ou absente::${f.nom} : ${f.raisons.join(" ; ")}`);
  if (bloquees.length) process.exitCode = 3;
}
