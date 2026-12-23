/* LE FICHIER QU'UN SERVEUR LOCAL PEUT LIRE (ticket 186, CodeQL 13 à 20, 23/12/2026). Une adresse vient du réseau, même en
 * local : on la résout, puis on vérifie qu'elle est restée SOUS le dossier servi. Le séparateur compte : « dist-voisin »
 * commence aussi par « dist ». Rend le chemin d'un fichier existant, sinon null ; ne lève jamais. */
import fs from "node:fs";
import path from "node:path";

export function fichierServi(dossier, adresse) {
  let demande;
  try { demande = decodeURIComponent(String(adresse).split("?")[0]); } catch { return null; }
  if (demande.includes("\0")) return null;
  const racine = path.resolve(dossier);
  const chemin = path.resolve(racine, "." + (demande === "/" ? "/index.html" : demande));
  if (!chemin.startsWith(racine + path.sep)) return null;
  return fs.existsSync(chemin) && fs.statSync(chemin).isFile() ? chemin : null;
}
