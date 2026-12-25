import { useTheme } from "../lib/themeChoix";
import { PageTexte } from "../ui/page-texte";

export default function Manifeste() {
  useTheme();
  return <PageTexte cle="manifeste" />;
}
