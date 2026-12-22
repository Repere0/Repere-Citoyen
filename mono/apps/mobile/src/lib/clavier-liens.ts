/* TOUT LIEN S'OUVRE AU CLAVIER (audit du 22/12/2026 ; WCAG 2.1.1). react-native-web n'appelle pas onPress sur Entrée
   pour le rôle « link » : il compte sur le navigateur, qui n'ouvre au clavier que les vraies balises <a>. Nos cartes et
   le menu de l'ordinateur sont des <div role="link"> : ils prenaient le focus et ne répondaient pas. Un seul écouteur
   pour toute l'application web, plutôt qu'une correction par écran ; les <a> gardent leur comportement natif. */
import { Platform } from "react-native";

let pose = false;
export function poserClavierLiens() {
  if (pose || Platform.OS !== "web" || typeof document === "undefined") return;
  pose = true;
  document.addEventListener("keydown", e => {
    if (e.key !== "Enter" || e.repeat || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const cible = e.target;
    if (!(cible instanceof HTMLElement) || cible.tagName === "A" || cible.getAttribute("role") !== "link") return;
    if (cible.getAttribute("aria-disabled") === "true") return;
    e.preventDefault();
    cible.click();
  }, true);
}
