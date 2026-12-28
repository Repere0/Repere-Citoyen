#!/usr/bin/env node
/* GARDER LA DERNIÈRE VERSION PUBLIÉE QUAND UNE SOURCE ÉCHOUE (26/12/2026). La nuit du 25 au 26, l'archive des questions écrites est arrivée coupée :
 * le runner repart de rien, la famille entière a disparu du site. On recopie maintenant les fichiers de la publication précédente, AVEC LEUR DATE DE RELEVÉ :
 * l'écran dit leur âge (invariant 9), et l'état des données les signale au-delà du délai.
 *
 * Chaque fichier est contrôlé contre data/empreintes-publication.json, le manifeste de la dernière collecte, commité dans Git : jamais un fichier changé
 * ailleurs. Toute la famille, ou rien. Usage : node scripts/reprendre-publication.mjs <famille> <sortie> [manifeste] [adresse] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ecarts } from "./empreintes.mjs";

export const FAMILLES = {
  "questions-ecrites": ["questions-ecrites-index.json", "questions-ecrites/", "questions-ecrites-tranches/", "questions-recentes/"],
  "questions-gouvernement": ["questions-gouvernement-index.json", "questions-gouvernement/"],
  "scrutins": ["scrutins-index.json", "scrutins-details/", "scrutins-tranches/"],
  "rapports-deputes": ["rapports-deputes.json"],
  hatvp: ["hatvp.json"],
  "rapports-publics": ["rapports-publics/index.json", "rapports-publics/"],
};
const PUBLIEE = "https://repereapp.netlify.app/data";

/* Lecture de la publication en ligne, quatre essais espacés. Mesuré le 28/12/2026 : à 8 lectures de front, Netlify a rendu une page HTML
 * à la place de 143 fichiers sur 1 427 ; plus lentement, aucun. */
export const lecteur = (adresse = PUBLIEE) => async function lire(c, essai = 1) {
  try {
    const r = await fetch(`${adresse}/${c}`, { signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`HTTP ${r.status} ${c}`);
    if (/html/.test(r.headers.get("content-type") || "")) throw new Error(`page HTML à la place de ${c}`);
    return Buffer.from(await r.arrayBuffer());
  } catch (e) { if (essai >= 4) throw e; await new Promise(ok => setTimeout(ok, essai * 2000)); return lire(c, essai + 1); }
};

/* `ou` : les fichiers de la famille, pour une famille connue des seuls schémas (valider-donnees.mjs). */
export async function reprendre({ famille, sortie, manifeste, lire, ou = FAMILLES[famille] }) {
  if (!ou) throw new Error("famille inconnue : " + famille);
  const chemins = Object.keys(manifeste.fichiers || {}).filter(c => ou.some(o => (o.endsWith("/") ? c.startsWith(o) : c === o)));
  if (!chemins.includes(ou[0])) throw new Error(`${famille} : absente de la publication précédente, rien à reprendre`);
  const contenus = {};
  for (let i = 0; i < chemins.length; i += 8) await Promise.all(chemins.slice(i, i + 8).map(async c => { contenus[c] = await lire(c); }));
  const faux = ecarts(manifeste, contenus);
  if (faux.length) throw new Error(`${famille} : ${faux.length} fichier(s) différent(s) du manifeste, dont ${faux[0].chemin} ; rien n'est repris`);
  for (const o of ou) fs.rmSync(path.join(sortie, o), { recursive: true, force: true });
  for (const [c, t] of Object.entries(contenus)) { fs.mkdirSync(path.dirname(path.join(sortie, c)), { recursive: true }); fs.writeFileSync(path.join(sortie, c), t); }
  const tete = JSON.parse(contenus[ou[0]].toString());
  return { fichiers: chemins.length, releve: tete.source?.releve_le || tete.genere_le || tete.maj || null };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [famille, sortie, manifeste = "../data/empreintes-publication.json", adresse = PUBLIEE] = process.argv.slice(2);
  try {
    const r = await reprendre({ famille, sortie, manifeste: JSON.parse(fs.readFileSync(manifeste, "utf8")), lire: lecteur(adresse) });
    console.log(`${famille} : version précédente gardée, ${r.fichiers} fichier(s), relevé du ${r.releve}`);
  } catch (e) { console.error(String(e.message || e)); process.exitCode = 1; }
}
