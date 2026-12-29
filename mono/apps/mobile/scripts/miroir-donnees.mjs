// Complete dist/data avec les fichiers publics que la chaine du matin publie sur Netlify mais que
// l'extraction du HTML ne produit pas (votes, questions au Gouvernement, agendas, groupes, photos...).
// Sans cela, la version Vercel affiche des erreurs sur ces ecrans. Copie, au moment du build, de fichiers
// publics deja publies par Repere ; au runtime, l'application ne lit toujours que sa propre origine
// (invariant 1 et 2). Un fichier absent n'arrete jamais le build : l'ecran applique la doctrine du vide.
import { existsSync, mkdirSync, writeFileSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { ecarts, sha256, NOM_MANIFESTE } from "../../../scripts/empreintes.mjs";

export const BASE_PUBLIQUE = "https://repereapp.netlify.app/data";
export const FICHIERS = [
  "scrutins-index.json", "scrutins-solennels.json", "scrutins-solennels-recents.json",
  "questions-gouvernement-index.json", "questions-ecrites-index.json", "insee-idf.json", "agenda-an.json", "calendrier-senat.json", "actuelles-rss.json",
  "codes-postaux.json", "resumes-clairs.json", "deputes-groupes.json", "rapports-deputes.json", "mairies-idf.json", "agregats-regionaux.json",
  /* 22/12/2026 : les démarches de l'État (DINUM), produites par la chaîne du matin. */
  "aides-consultations.json",
  "demarches-etat.json",
  /* 22/12/2026 : quelques sites de l'État (SIG). */
  "sites-etat.json",
  /* 24/12/2026 : l'état de chaque famille de données (écran « Sources »). */
  "etat-donnees.json",
  /* 28/12/2026 : la provenance de chaque famille ; la collecte suivante y relit son historique (lignage.mjs). */
  "_lineage.json",
  /* 24/12/2026 : ce que Repère a pour chaque commune (écran « La couverture des données »). */
  "couverture-idf.json",
  /* 17/11/2026 : Paris par arrondissement (circonscriptions et maires d'arrondissement). */
  "paris-arrondissements.json",
  /* 24/12/2026 : budgets votés des arrondissements (ODbL, ADR 0036). */
  "paris-budgets.json",
  /* 12/11/2026 : les photos des candidats (ADR 0008) sont produites par la chaine, pas versionnees : sans cette
     ligne, la version web de l'application ne les recevait jamais. */
  "presidentielle-2027/photos.json",
  /* 13/11/2026 : MEME OUBLI, DEUX FOIS DE SUITE. Le plan de l'hemicycle et les senateurs sont produits par la
     chaine du matin ; sans ces deux lignes, l'application servie depuis sa propre origine ne les recevait pas,
     et l'onglet Senat affichait « Repere ne publie pas encore la liste des senateurs » alors que la collecte
     avait reussi sur le runner (348 senateurs). Une garde du banc (tests/chaine.test.mjs) refuse desormais
     qu'une adresse de fichier entier existe sans etre ici ou produite par l'extraction. */
  "hemicycle-plan.json", "senateurs.json", "hatvp.json",
  /* 16/12/2026 (chantier Sénat) : l'index des travaux du Sénat ; les fichiers qu'il déclare (une catégorie, une année
     ou un mois, un sénateur) sont pris ensuite, d'après l'index lui-même (travauxDuSenat). */
  "senat/travaux/index.json",
  /* 16/12/2026 (chantier Sénat, D27) : l'index des photos des sénateurs (Wikimedia Commons sous licence libre) ; une
     photo par fichier, prise ensuite d'après l'index (photosDuSenat). */
  "senat/photos/index.json",
  /* 28/12/2026 : l'index des rapports publics ; un fichier par année, pris ensuite d'après l'index (rapportsPublics). */
  "rapports-publics/index.json",
];
const LOTS = ["scrutins-details", "questions-gouvernement", "questions-ecrites", "questions-ecrites-tranches", "questions-recentes", "scrutins-tranches"];
/* LES FICHIERS QUE L'EXTRACTION PRODUIT AVEC LES RELEVES DE LA NUIT (02/12/2026). Sur le runner Cloudflare, les
   releves (maires.json, comptes-*.json, elus-locaux.json) n'existent pas : l'extraction y retombe sur le bloc fige.
   Ces fichiers-la doivent donc etre ceux de la collecte, conformes au manifeste de Git ; la garde `conformite`
   refuse la production sinon. */
export const PRODUITS_COLLECTE = ["index.json", "communes-beta.json", "comptes-regions.json", "departments/", "elus-regions/"];
const estProduit = chemin => PRODUITS_COLLECTE.some(p => p.endsWith("/") ? chemin.startsWith(p) : chemin === p);

function fichiersDe(dossier) {
  const out = [];
  const parcourir = d => {
    for (const n of readdirSync(d).sort()) {
      const f = join(d, n);
      if (statSync(f).isDirectory()) { parcourir(f); continue; }
      const chemin = relative(dossier, f).split(sep).join("/");
      if (chemin !== NOM_MANIFESTE) out.push(chemin);
    }
  };
  if (existsSync(dossier)) parcourir(dossier);
  return out;
}
const MAX_LOTS = 400;

/* Trois essais quand le réseau coupe (aucune réponse) ; un code du serveur, même 404, est une réponse. `reprises` : ce qu'il reste
   de nouvelles tentatives pour TOUT le miroir (20) ; site injoignable, on ne l'attend pas 1 200 fois. */
async function lire(base, chemin, fetchFn, reprises) {
  let r = await lireUneFois(base, chemin, fetchFn);
  for (let i = 1; i < 3 && r.statut === 0 && reprises.reste > 0; i++) { reprises.reste--; await new Promise(ok => setTimeout(ok, reprises.attente * i)); r = await lireUneFois(base, chemin, fetchFn); }
  return r;
}
async function lireUneFois(base, chemin, fetchFn) {
  try {
    const r = await fetchFn(`${base}/${chemin}`);
    if (!r.ok) return { statut: r.status };
    const t = await r.text(); JSON.parse(t); // refuse une page d'erreur HTML servie en 200
    return { statut: 200, t };
  } catch (e) { return { statut: 0, erreur: String(e.message || e) }; }
}

/* INTEGRITE (01/12/2026, mega-patch securite, lot A). Avec `manifeste` (data/empreintes-publication.json, lu dans
   Git par build-web.mjs), un fichier recu n'est pose que si son empreinte SHA-256 est celle que la collecte a
   commitee. Sinon il va dans `bilan.alteres`, n'est jamais copie, et verdictMiroir bloque la production. */
export async function miroir(dossier, { base = BASE_PUBLIQUE, fetchFn = fetch, manifeste = null, attente = 1500 } = {}) {
  const reprises = { reste: 20, attente };
  const bilan = { copies: [], manquants: [], alteres: [], remplaces: [], perimes: [] };
  const poser = (chemin, t) => {
    const f = join(dossier, chemin); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, t); bilan.copies.push(chemin);
  };
  const prendre = async chemin => {
    if (existsSync(join(dossier, chemin))) return "present";
    const r = await lire(base, chemin, fetchFn, reprises);
    if (r.t !== undefined) {
      const e = manifeste ? ecarts(manifeste, { [chemin]: r.t }) : [];
      if (e.length) { bilan.alteres.push(...e); return "altere"; }
      poser(chemin, r.t); return "copie";
    }
    bilan.manquants.push(`${chemin} (${r.statut || r.erreur})`); return r.statut;
  };
  /* REMPLACER (02/12/2026) : un fichier deja la (produit par l'extraction locale) mais dont l'empreinte differe du
     manifeste de Git n'est pas celui que la collecte a publie. On prend celui de Netlify, s'il est conforme ;
     sinon il reste local et va dans `perimes`, ce qui bloque la production (verdictMiroir). */
  if (manifeste && manifeste.fichiers) {
    for (const chemin of fichiersDe(dossier)) {
      const attendu = manifeste.fichiers[chemin];
      if (!attendu || sha256(readFileSync(join(dossier, chemin))) === attendu) continue;
      const r = await lire(base, chemin, fetchFn, reprises);
      if (r.t === undefined) { bilan.perimes.push(`${chemin} (${r.statut || r.erreur})`); continue; }
      if (ecarts(manifeste, { [chemin]: r.t }).length) { bilan.perimes.push(`${chemin} (empreinte differente chez ${base})`); continue; }
      writeFileSync(join(dossier, chemin), r.t); bilan.remplaces.push(chemin);
    }
  }
  for (const f of FICHIERS) await prendre(f);
  for (const f of travauxDuSenat(dossier)) await prendre(f);
  for (const f of photosDuSenat(dossier)) await prendre(f);
  for (const f of rapportsPublics(dossier)) await prendre(f);
  const depts = existsSync(join(dossier, "departments")) ? readdirSync(join(dossier, "departments")).filter(f => f.endsWith(".json")) : [];
  for (const d of depts) await prendre(`photos-elus/${d}`);
  /* 09/12/2026 : les délibérations, produites par la collecte du matin (pas par l'extraction), un fichier par département. */
  for (const d of depts) await prendre(`deliberations/${d}`);
  for (const rep of LOTS) {
    for (let n = 0; n < MAX_LOTS; n++) {
      const s = await prendre(`${rep}/${String(n).padStart(4, "0")}.json`);
      if (s === 404 || s === 0) { bilan.manquants.pop(); if (s === 0) bilan.manquants.push(`${rep} (reseau)`); break; }
    }
  }
  /* 29/12/2026 : tout le reste de ce que la collecte a publié, d'après le manifeste de Git (deliberations/meta.json manquait, faute d'une ligne ci-dessus). */
  const dejaDits = new Set([...bilan.manquants.map(m => m.split(" ")[0]), ...bilan.alteres.map(x => x.chemin)]);
  for (const f of Object.keys(manifeste?.fichiers || {})) if (!dejaDits.has(f)) await prendre(f);
  return bilan;
}

/* Les fichiers des travaux du Sénat, tels que l'index publié les déclare. Index absent ou illisible : aucun (l'écran
   applique la doctrine du vide). Seuls des chemins `senat/…/*.json` sont acceptés : un index altéré ne fait pas
   télécharger autre chose. */
export function travauxDuSenat(dossier) {
  const f = join(dossier, "senat/travaux/index.json");
  if (!existsSync(f)) return [];
  let ix; try { ix = JSON.parse(readFileSync(f, "utf8")); } catch { return []; }
  const chemins = [...(ix.categories || []).flatMap(c => c.fichiers || []), ...(ix.senateurs || []).map(m => `senat/senateurs/${m}.json`)];
  return chemins.filter(c => typeof c === "string" && /^senat\/(travaux|senateurs)\/[A-Za-z0-9_-]+\.json$/.test(c));
}

/* Le manifeste commite par le bot (data/empreintes-publication.json). Absent : null (le build decide). Present mais
   illisible, d'un autre algorithme ou vide : erreur. Un manifeste douteux n'est jamais traite comme une absence. */
/* Les photos des sénateurs, telles que leur index publié les déclare (un matricule du Sénat : cinq chiffres et une
   lettre). Index absent ou illisible : aucune, et la fiche garde ses initiales. Un index altéré ne fait pas
   télécharger autre chose que senat/photos/<matricule>.json. */
export function photosDuSenat(dossier) {
  const f = join(dossier, "senat/photos/index.json");
  if (!existsSync(f)) return [];
  let ix; try { ix = JSON.parse(readFileSync(f, "utf8")); } catch { return []; }
  return (Array.isArray(ix.matricules) ? ix.matricules : []).filter(m => typeof m === "string" && /^\d{5}[A-Z]$/.test(m)).map(m => `senat/photos/${m}.json`);
}

/* Un fichier de rapports par année déclarée dans l'index ; une année qui n'est pas un nombre de quatre chiffres est ignorée. */
export function rapportsPublics(dossier) {
  const f = join(dossier, "rapports-publics/index.json");
  if (!existsSync(f)) return [];
  let ix; try { ix = JSON.parse(readFileSync(f, "utf8")); } catch { return []; }
  return (Array.isArray(ix.annees) ? ix.annees : []).filter(a => Number.isInteger(a) && a > 1900 && a < 2100).map(a => `rapports-publics/${a}.json`);
}

export function chargerManifeste(fichier) {
  if (!existsSync(fichier)) return null;
  let m;
  try { m = JSON.parse(readFileSync(fichier, "utf8")); } catch (e) { throw new Error(`manifeste illisible (${fichier}) : ${e.message}`); }
  const valeurs = m && m.fichiers && typeof m.fichiers === "object" ? Object.values(m.fichiers) : [];
  if (m?.v !== 1 || m?.algorithme !== "sha256" || !valeurs.length || !valeurs.every(v => /^[0-9a-f]{64}$/.test(v)))
    throw new Error(`manifeste invalide (${fichier}) : attendu v 1, sha256, au moins une empreinte de 64 caracteres hexadecimaux`);
  return m;
}

/* LE BUILD DE PRODUCTION REFUSE UNE APPLICATION VIDE (23/11/2026, audit pré-bêta M7).
   Un fichier absent n'arrête pas le build (doctrine du vide : l'écran le dit). Mais si la MOITIÉ au moins des
   fichiers attendus manque, ce n'est plus un fichier absent : Netlify est injoignable ou a publié autre chose, et
   l'application partirait en ligne sans votes, sans calendrier, sans questions au Gouvernement. Mesuré dans le
   conteneur de développement (Netlify refusé) : 0 copié, 123 introuvables, build « réussi ». Ici, en CI : échec. */
export function verdictMiroir(bilan) {
  const manquent = FICHIERS.filter(f => bilan.manquants.some(m => m.startsWith(f + " ")));
  const alteres = bilan.alteres || [];
  const perimes = bilan.perimes || [];
  const bloquant = manquent.length * 2 >= FICHIERS.length || alteres.length > 0 || perimes.length > 0;
  return { bloquant, manquent, alteres, perimes };
}

/* GARDE FINALE DE LA PRODUCTION (02/12/2026). Apres le miroir : chaque fichier produit avec les releves
   (PRODUITS_COLLECTE) doit etre au manifeste de Git et lui etre conforme, et l'index doit porter la date des
   maires releves (sources.elus.maires_maj). Sinon l'application partirait avec les elus du bloc fige. */
export function conformite(dossier, manifeste) {
  const erreurs = [];
  const f = (manifeste && manifeste.fichiers) || {};
  for (const chemin of fichiersDe(dossier)) {
    if (!estProduit(chemin)) continue;
    if (!f[chemin]) erreurs.push(`${chemin} : absent du manifeste`);
    else if (sha256(readFileSync(join(dossier, chemin))) !== f[chemin]) erreurs.push(`${chemin} : empreinte differente`);
  }
  try {
    const idx = JSON.parse(readFileSync(join(dossier, "index.json"), "utf8"));
    if (!(idx && idx.sources && idx.sources.elus && idx.sources.elus.maires_maj)) erreurs.push("index.json sans sources.elus.maires_maj : les maires seraient ceux du bloc fige");
  } catch (e) { erreurs.push("index.json illisible ou absent (" + e.message + ")"); }
  return { erreurs };
}
