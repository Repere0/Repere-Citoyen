/* L'écran d'ouverture du web (scripts/ouverture-web.mjs) couvre la page jusqu'au premier dessin. Deux fins, une seule règle :
 * l'application est dessinée (ui/demarrage.tsx), ou elle a planté et le filet doit se voir (ui/filet.tsx). */
import { Platform } from "react-native";

export const ouvertureWeb = () => (Platform.OS === "web" && typeof document !== "undefined" ? document.getElementById("ouverture") : null);

/* L'écran attend que la page se pose : trois images de suite sans texte nouveau, une demi-seconde au plus. Lever plus tôt
   montrait la page se mettre en place (décalage 0,337 sur l'Assemblée, une fois sur trois). */
const ATTENTE_MAX = 500;
export function leverOuverture(sansAttendre = false): void {
  const o = ouvertureWeb();
  if (!o) return;
  if (sansAttendre) { o.remove(); return; }
  const debut = Date.now(), racine = document.getElementById("root");
  let taille = -1, calme = 0;
  const image = () => {
    const t = racine?.textContent?.length ?? 0;
    calme = t > 0 && t === taille ? calme + 1 : 0;
    taille = t;
    if (calme < 3 && Date.now() - debut < ATTENTE_MAX) { requestAnimationFrame(image); return; }
    o.classList.add("part");
    setTimeout(() => o.remove(), 200);
  };
  requestAnimationFrame(image);
}
