/* L'ONGLET « FINANCES » : l'écran « Où va l'argent » (ui/ecran-argent.tsx). Seule adresse de cet
 * écran depuis le 16/11/2026 : /argent y redirige.
 * Refonte desktop (porteur, 03/12/2026) : sur ordinateur, le budget vit dans « Ma commune » (colonne du milieu) ;
 * /finances y mène, l'adresse partagée reste valide. Sur téléphone, rien ne change. */
import { Redirect, useLocalSearchParams } from "expo-router";
import { useBureau } from "../../lib/bureau";
import EcranArgent from "../../ui/ecran-argent";

export default function Finances() {
  const { bureau } = useBureau();
  /* « Le budget en détail » (évolution, recettes, médiane), depuis Ma commune : l'écran complet, même sur ordinateur. */
  const { detail } = useLocalSearchParams<{ detail?: string }>();
  return bureau && detail !== "1" ? <Redirect href="/chez-vous" /> : <EcranArgent />;
}
