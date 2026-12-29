/* « KIT MÉDIA » (porteur, 29/12/2026) : présentation, méthode, chiffres datés et limites. Le même texte que docs/kit-media.md. */
import texte from "../lib/textes/kit-media.json";
import { useTheme } from "../lib/themeChoix";
import { PageTexte } from "../ui/page-texte";

export default function KitMedia() {
  useTheme();
  return <PageTexte cle="kit-media" texte={texte} />;
}
