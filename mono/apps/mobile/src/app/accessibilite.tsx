import texte from "../lib/textes/accessibilite.json";
import { useTheme } from "../lib/themeChoix";
import { PageTexte } from "../ui/page-texte";

export default function Accessibilite() {
  useTheme();
  return <PageTexte cle="accessibilite" texte={texte} />;
}
