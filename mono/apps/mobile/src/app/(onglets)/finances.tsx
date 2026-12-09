/* L'ONGLET « FINANCES » : l'écran « Où va l'argent » (ui/ecran-argent.tsx). Seule adresse de cet
 * écran depuis le 16/11/2026 : /argent y redirige.
 * Refonte desktop (porteur, 03/12/2026) : sur ordinateur, le budget vit dans « Ma commune » (colonne du milieu) ;
 * /finances y mène, l'adresse partagée reste valide. Sur téléphone, rien ne change. */
import { Platform } from "react-native";
import { Redirect, useLocalSearchParams } from "expo-router";
import { useBureau } from "../../lib/bureau";
import EcranArgent from "../../ui/ecran-argent";
import { useTheme } from "../../lib/themeChoix";

export default function Finances() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const { bureau } = useBureau();
  /* « Le budget en détail » (évolution, recettes, médiane), depuis Ma commune : l'écran complet, même sur ordinateur. */
  const { detail } = useLocalSearchParams<{ detail?: string }>();
  /* Un lien profond (« /finances#meaux-77/2024 », V1.1) ouvre l'écran complet, même sur ordinateur : sinon l'année se perd. */
  const lienProfond = Platform.OS === "web" && typeof window !== "undefined" && window.location.hash.length > 1;
  return bureau && detail !== "1" && !lienProfond ? <Redirect href="/chez-vous" /> : <EcranArgent />;
}
