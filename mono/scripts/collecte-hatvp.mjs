/* LA PAGE D'UN PARLEMENTAIRE SUR HATVP.FR (porteur, 28/12/2026, ADR 0047). Une adresse par député et par sénateur, rien d'autre.
 *
 * La liste publiée dit aussi le type, le statut et les dates de chaque déclaration : RIEN de cela n'est écrit (invariant 8). Être dans
 * la liste ne prouve d'ailleurs pas qu'une déclaration existe : elle contient des lignes « En cours » et « Déclaration non déposée ».
 * Le rapprochement se fait par l'identifiant de l'Assemblée ou du Sénat, ET le nom doit concorder. Sans identifiant publié, par le nom
 * et le prénom exacts, seulement si une seule page y répond. Au moindre doute, aucun lien.
 * Usage : node scripts/collecte-hatvp.mjs <dossier data> [liste.csv] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const LISTE = "https://www.hatvp.fr/livraison/opendata/liste.csv";
const FICHE = "https://www.data.gouv.fr/api/1/datasets/liste-des-responsables-publics-ayant-effectue-des-declarations-de-situation-patrimoniale-et-dinterets/";
const PART = 0.9;
const COLONNES = ["prenom", "nom", "type_mandat", "url_dossier", "id_origine"];
export const plat = t => String(t || "").normalize("NFD").replace(/[^a-zA-Z]/g, "").toLowerCase();

/* Les seules colonnes lues sont celles de COLONNES : le reste ne quitte pas cette fonction. */
export function lireListe(csv) {
  const lignes = String(csv).replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean), tete = lignes[0].split(";"), rang = COLONNES.map(c => tete.indexOf(c));
  if (rang.includes(-1)) throw new Error(`colonne absente de la liste : ${COLONNES.filter((_, i) => rang[i] < 0).join(", ")}`);
  const out = [];
  for (const l of lignes.slice(1)) {
    const c = l.split(";");
    if (l.includes('"') || c.length !== tete.length) continue; /* une ligne a guillemets decale les colonnes : aucun lien plutot qu'un faux */
    const x = Object.fromEntries(COLONNES.map((n, i) => [n, c[rang[i]].trim()])), m = /^\/pages_nominatives\/([\p{L}0-9()'._-]+)$/u.exec(x.url_dossier);
    if (m && (x.type_mandat === "depute" || x.type_mandat === "senateur")) out.push({ mandat: x.type_mandat, id: x.id_origine, nom: x.nom, prenom: x.prenom, page: m[1] });
  }
  return out;
}

/* personnes : [{cle, id, nom, prenom}] -> { cle: page }. */
export function rapprocher(liste, mandat, personnes) {
  const L = liste.filter(x => x.mandat === mandat), pages = {}, bilan = { total: personnes.length, id: 0, nom: 0, sans: 0, refus: 0 };
  const seule = xs => { const s = new Set(xs.map(x => x.page)); return s.size === 1 ? [...s][0] : null; };
  for (const p of personnes) {
    const parId = L.filter(x => x.id && x.id === p.id), concordants = parId.filter(x => plat(x.nom) === plat(p.nom));
    const memeNom = L.filter(x => plat(x.nom) === plat(p.nom) && plat(x.prenom) === plat(p.prenom));
    const homonymes = personnes.filter(q => plat(q.nom) === plat(p.nom) && plat(q.prenom) === plat(p.prenom)).length > 1;
    let page = seule(concordants);
    if (page) bilan.id++;
    /* Une ligne du même nom qui porte un AUTRE identifiant est celle d'une autre personne : elle ferme le repli par le nom. */
    else if (!parId.length && !homonymes && memeNom.every(x => !x.id) && (page = seule(memeNom))) bilan.nom++;
    /* Le nom ou l'identifiant est dans la liste, mais le lien n'est pas sûr : "" (l'écran dit « adresse indisponible », pas « non trouvé »). */
    else if (parId.length || memeNom.length) { bilan.refus++; pages[p.cle] = ""; continue; }
    if (page) pages[p.cle] = page; else bilan.sans++;
  }
  return { pages, bilan };
}

const jourParis = d => new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
async function principal() {
  const [sortie, local] = process.argv.slice(2);
  if (!sortie) throw new Error("usage : collecte-hatvp.mjs <dossier> [liste.csv]");
  const lire = f => JSON.parse(fs.readFileSync(path.join(sortie, f), "utf8")), options = ms => ({ headers: { "user-agent": "Repere/1.0 (application civique)" }, signal: AbortSignal.timeout(ms) });
  const fiche = await fetch(FICHE, options(30000)).then(r => { if (!r.ok) throw new Error(`fiche data.gouv.fr : HTTP ${r.status}`); return r.json(); });
  if (!["fr-lo", "lov2"].includes(fiche.license)) throw new Error(`licence relevée « ${fiche.license} », Licence Ouverte attendue`);
  const r = await fetch(LISTE, { ...options(120000), method: local ? "HEAD" : "GET" });
  if (!r.ok) throw new Error(`liste : HTTP ${r.status}`);
  const modifie = new Date(r.headers.get("last-modified") || NaN);
  if (isNaN(modifie)) throw new Error("la liste ne dit plus sa date");
  const liste = lireListe(local ? fs.readFileSync(local, "utf8") : await r.text());
  const deputes = rapprocher(liste, "depute", Object.values(lire("deputes.json").deputes).filter(d => d?.acteurRef).map(d => ({ cle: d.acteurRef, id: d.acteurRef.slice(2), nom: d.nom, prenom: d.prenom })));
  /* Sans la liste du Sénat, ses fiches diront que le rapprochement n'est pas disponible : jamais « non trouvé ». */
  const senat = fs.existsSync(path.join(sortie, "senateurs.json")) ? rapprocher(liste, "senateur", lire("senateurs.json").senateurs.map(s => ({ cle: s.id, id: s.id, nom: s.nom, prenom: s.prenom }))) : null;
  for (const [n, x] of [["députés", deputes], ["sénateurs", senat]]) {
    if (!x) { console.log("::warning::HATVP : pas de liste des sénateurs, rapprochement non fait pour eux"); continue; }
    console.log(`HATVP, ${n} : ${JSON.stringify(x.bilan)}`);
    /* Un rapprochement casse dirait « non trouvé » de presque tous : rien n'est écrit. */
    if (x.bilan.id + x.bilan.nom < x.bilan.total * PART) throw new Error(`${n} : ${x.bilan.id + x.bilan.nom} pages sur ${x.bilan.total}, rapprochement douteux`);
  }
  const fichier = { v: 1, genere_le: jourParis(new Date()), source: { producteur: "Haute Autorité pour la transparence de la vie publique", licence: fiche.license === "lov2" ? "Licence Ouverte 2.0" : "Licence Ouverte", url: LISTE, maj: jourParis(modifie) },
    deputes: deputes.pages, ...(senat ? { senateurs: senat.pages } : {}) };
  fs.writeFileSync(path.join(sortie, "hatvp.json"), JSON.stringify(fichier));
  console.log(`hatvp.json : liste du ${fichier.source.maj}, ${Math.round(JSON.stringify(fichier).length / 1024)} Ko`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) principal().catch(e => { console.error("HATVP : " + e.message); process.exit(1); });
