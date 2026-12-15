/* LISTE BLANCHE DU BOT DE COLLECTE (01/12/2026, mega-patch securite, lot A ; tests/garde-commit-bot.test.mjs).
 *
 *   git diff --cached --name-only | node mono/scripts/garde-commit-bot.mjs
 *
 * Code 0 si chaque chemin est une sortie de donnees de la chaine, code 1 sinon (et la liste des refuses).
 * Decision du porteur (01/12/2026) : le bot n'ecrit que des donnees (data/, mono/data/), jamais mono/apps/ ni aucun
 * code. Les autres entrees ci-dessous sont des fichiers de DONNEES nommes un par un, que la chaine reecrit chaque
 * matin (mesure sur les commits du bot du 25 au 30/11/2026) : sans eux la collecte echouerait, et avec elle le
 * manifeste d'empreintes. Un motif large (outils/*, mono/scripts/*) n'est jamais permis : ces dossiers portent du code. */
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const PERMIS = [
  /^data\/(journal_collecte|etat_collecte|etat_collectes|empreintes-publication)\.json$/,
  /^data\/circos_ministere\.xlsx$/,
  /^data\/auto\/[^/]+\.md$/,
  /^data\/presidentielle-2027\/[^/]+\.json$/,
  /^mono\/data\/.+\.json$/,
  /^docs\/schema_[a-z_]+\.md$/,
  /^outils\/(agenda_an|evenements|scrutins_an|circos|senateurs_idf)\.json$/,
  /^mono\/scripts\/(deputes|noms-communes|projets|scrutins)\.json$/,
  /^app_repere_v18_20\.html$/,
  /^site_donnees\/[^/]+$/,
];

export function horsListe(chemins) {
  return chemins.filter(c => c && (c.split("/").some(p => p === ".." || p === ".") || !PERMIS.some(r => r.test(c))));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const chemins = readFileSync(0, "utf8").split("\n").map(l => l.trim()).filter(Boolean);
  const refuses = horsListe(chemins);
  if (refuses.length) {
    console.log(`Le bot de collecte refuse d'enregistrer ${refuses.length} chemin(s) qui ne sont pas des sorties de donnees :`);
    for (const r of refuses) console.log("  " + r);
    process.exit(1);
  }
  console.log(`Liste blanche du bot : ${chemins.length} chemin(s), tous permis.`);
}
