/* L'application mobile vit HORS de l'espace de travail pnpm (voir
 * mono/pnpm-workspace.yaml) : Metro ne devine donc pas le monorepo. On lui
 * dit ou lire le code partage — packages/core et packages/data-utils, relies
 * par des liens `file:` — et rien d'autre. */
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
// data/contenu : fiches de l'écran de prévisualisation dev (dev-impact.tsx), à la racine du dépôt.
config.watchFolders = [path.resolve(__dirname, "../../packages"), path.resolve(__dirname, "../../../data/contenu")];
config.resolver.nodeModulesPaths = [path.resolve(__dirname, "node_modules")];
config.resolver.unstable_enableSymlinks = true;

/* LE CODE COMMUN DU WEB, ALLÉGÉ (23/12/2026, porteur, ticket 212). Deux remplacements, sur le web SEULEMENT :
 *   - la table des pictogrammes Ionicons : 1 357 noms, alors que la police du web n'en garde que ceux cités dans src/
 *     (scripts/pictogrammes.mjs). La même fonction choisit les deux : un nom ne peut pas être dans l'une et pas dans l'autre ;
 *   - expo-file-system : lib/memoire.ts et lib/cache.ts ne s'en servent que sur le téléphone.
 * Fait ici, et pas après l'export : le nom du fichier produit suit son contenu, le cache du navigateur reste juste. */
const fs = require("fs");
const { nomsIonicons, sourcesApp, tableIonicons } = require("./scripts/pictogrammes.mjs");
const table = tableIonicons();
const reduite = path.join(__dirname, "node_modules", ".cache", "ionicons-web.json");
fs.mkdirSync(path.dirname(reduite), { recursive: true });
fs.writeFileSync(reduite, JSON.stringify(Object.fromEntries(nomsIonicons(sourcesApp(), table).map(n => [n, table[n]]))));
const suivant = config.resolver.resolveRequest;
config.resolver.resolveRequest = (contexte, nom, plateforme) => {
  if (plateforme === "web") {
    if (nom === "expo-file-system") return { type: "sourceFile", filePath: path.join(__dirname, "web", "fichiers-web.js") };
    if (/glyphmaps\/Ionicons\.json$/.test(nom)) return { type: "sourceFile", filePath: reduite };
  }
  return (suivant || contexte.resolveRequest)(contexte, nom, plateforme);
};
module.exports = config;
