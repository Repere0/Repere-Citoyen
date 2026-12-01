/* OUVRIR UN LIEN (01/12/2026, mega-patch securite, lot C). Le SEUL endroit de l'application qui ouvre une adresse
 * (garde : tests/liens.test.mjs). Le lien passe par lienSur (https: et mailto: seulement) ; un lien refuse ne fait
 * rien. Sur le web, mailto: passe par window.location (react-native-web ouvrait un onglet vide, 26/11/2026). */
import { Linking, Platform } from "react-native";
import { lienSur } from "./lien-sur.js";

export function ouvrirLien(url: unknown): Promise<void> {
  const sur = lienSur(url);
  if (!sur) return Promise.resolve();
  if (Platform.OS === "web" && typeof window !== "undefined") {
    if (sur.startsWith("mailto:")) window.location.href = sur;
    else window.open(sur, "_blank", "noopener,noreferrer");
    return Promise.resolve();
  }
  return Linking.openURL(sur).then(() => undefined, () => undefined);
}
