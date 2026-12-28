import texte from "../lib/textes/correction.json";
import { useTheme } from "../lib/themeChoix";
import { PageTexte } from "../ui/page-texte";

export default function Correction() {
  useTheme();
  return <PageTexte cle="correction" texte={texte} />;
}
