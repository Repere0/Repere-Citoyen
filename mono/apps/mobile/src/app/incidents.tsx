import texte from "../lib/textes/incidents.json";
import { useTheme } from "../lib/themeChoix";
import { PageTexte } from "../ui/page-texte";

export default function Incidents() {
  useTheme();
  return <PageTexte cle="incidents" texte={texte} />;
}
