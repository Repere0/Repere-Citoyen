import { useTheme } from "../lib/themeChoix";
import { PageTexte } from "../ui/page-texte";

export default function Incidents() {
  useTheme();
  return <PageTexte cle="incidents" />;
}
