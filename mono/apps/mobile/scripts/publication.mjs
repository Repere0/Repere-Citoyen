/* L'ÉTAT DE LA PUBLICATION (porteur, 25/12/2026) : `data/publication.json` dit quand la dernière collecte a réussi, et si Netlify et Git se contredisent.
 *   - une construction normale écrit { collecte, statut: "ok" } ; `collecte` est l'heure du manifeste de Git, donc d'une collecte allée jusqu'au bout ;
 *   - une construction BLOQUÉE parce que Netlify et Git diffèrent laisse un témoin (.desynchro). cloudflare.yml remet alors en ligne la dernière version
 *     cohérente, à l'identique, avec statut: "desynchro". Un site bloqué ne pourrait pas l'annoncer autrement.
 * Usage : node scripts/publication.mjs --desynchro <dist remis en ligne>   (exige le témoin) */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const NOM = "publication.json";
const temoin = app => join(app, ".desynchro");
export function noterDesynchro(app, jour = new Date()) { writeFileSync(temoin(app), jour.toISOString()); }
export const estDesynchro = app => existsSync(temoin(app));
export function ecrirePublication(dist, manifeste) {
  writeFileSync(join(dist, "data", NOM), JSON.stringify({ v: 1, collecte: manifeste?.genere_le ?? null, statut: "ok" }));
}
/* La même version, avec le seul fichier d'état changé, et son empreinte dans le manifeste servi. */
export function marquerDesynchro(dist, constat = new Date()) {
  const f = join(dist, "data", NOM), m = join(dist, "data", "empreintes.json"), avant = JSON.parse(readFileSync(f, "utf8"));
  const texte = JSON.stringify({ ...avant, statut: "desynchro", depuis: avant.statut === "desynchro" ? avant.depuis : constat.toISOString() });
  writeFileSync(f, texte);
  const manifeste = JSON.parse(readFileSync(m, "utf8")); manifeste.fichiers[NOM] = createHash("sha256").update(texte).digest("hex");
  writeFileSync(m, JSON.stringify(manifeste));
}
if (process.argv[2] === "--desynchro") {
  if (!estDesynchro(process.cwd())) { console.error("Aucun témoin de désynchronisation : rien n'est remis en ligne."); process.exit(1); }
  marquerDesynchro(process.argv[3]); rmSync(temoin(process.cwd()));
  console.log("Dernière version cohérente prête, marquée « désynchro ».");
}
