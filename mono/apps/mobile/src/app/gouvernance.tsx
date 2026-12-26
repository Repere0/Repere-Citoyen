import { useTheme } from "../lib/themeChoix";
import { PageTexte } from "../ui/page-texte";

export default function Gouvernance() {
  useTheme();
  return <PageTexte cle="gouvernance" />;
}
