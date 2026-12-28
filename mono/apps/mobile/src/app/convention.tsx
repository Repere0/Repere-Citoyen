import texte from "../lib/textes/convention.json";
import { useTheme } from "../lib/themeChoix";
import { PageTexte } from "../ui/page-texte";

export default function Convention() {
  useTheme();
  return <PageTexte cle="convention" texte={texte} />;
}
