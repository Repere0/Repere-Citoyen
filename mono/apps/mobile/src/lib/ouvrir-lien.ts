/* OUVRIR UN LIEN (01/12/2026, mega-patch securite, lot C). Le SEUL endroit de l'application qui ouvre une adresse
 * (garde : tests/liens.test.mjs). Le lien passe par lienSur (https: et mailto: seulement) ; un lien refuse ne fait
 * rien. Sur le web, mailto: passe par window.location (react-native-web ouvrait un onglet vide, 26/11/2026). */
import { Linking, Platform } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { lienSur } from "./lien-sur.js";

export function ouvrirLien(url: unknown): Promise<void> {
  const sur = lienSur(url);
  if (!sur) return Promise.resolve();
  if (Platform.OS === "web" && typeof window !== "undefined") {
    if (sur.startsWith("mailto:")) window.location.href = sur;
    else window.open(sur, "_blank", "noopener,noreferrer");
    return Promise.resolve();
  }
  /* Bench du 08/12/2026 (Léa, Android) : ouverte dans Chrome, une source sortait de l'application ; au retour, Android
     pouvait la relancer à l'accueil. Un onglet intégré (Custom Tabs, SFSafariViewController) reste dans la pile :
     « Retour » revient à la page d'où on venait. mailto: et tout échec : l'ouverture classique. */
  if (sur.startsWith("mailto:")) return Linking.openURL(sur).then(() => undefined, () => undefined);
  return WebBrowser.openBrowserAsync(sur).then(() => undefined, () => Linking.openURL(sur).then(() => undefined, () => undefined));
}
