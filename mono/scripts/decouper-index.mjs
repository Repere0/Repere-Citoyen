/* UN INDEX TROP LOURD, EN DEUX NIVEAUX (22 et 23/12/2026) : la tête garde les plus récents, les tranches portent tout.
 * L'écran s'ouvre avec la tête ; il demande les tranches quand on cherche. */
import fs from "node:fs";
import path from "node:path";

export function decouperIndex(entier, liste, { recentes, tranche }) {
  const tout = entier[liste];
  if (tout.length <= recentes) return { tete: entier, tranches: [] };
  const tranches = [];
  for (let i = 0; i < tout.length; i += tranche) tranches.push({ v: entier.v, source: entier.source, tranche: tranches.length, [liste]: tout.slice(i, i + tranche) });
  return { tete: { ...entier, tranches: tranches.length, [liste]: tout.slice(-recentes) }, tranches };
}
/* Les tranches de la veille partent d'abord : jamais deux relevés mêlés. */
export function ecrireTranches(dossier, tranches) {
  fs.rmSync(dossier, { recursive: true, force: true });
  if (!tranches.length) return;
  fs.mkdirSync(dossier, { recursive: true });
  tranches.forEach((t, i) => fs.writeFileSync(path.join(dossier, String(i).padStart(4, "0") + ".json"), JSON.stringify(t)));
}
