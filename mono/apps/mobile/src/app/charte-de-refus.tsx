import { useTheme } from "../lib/themeChoix";
import { PageTexte } from "../ui/page-texte";

export default function CharteDeRefus() {
  useTheme();
  return <PageTexte cle="charte-de-refus" />;
}
