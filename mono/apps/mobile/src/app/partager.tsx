/* L'ancienne page « Partager ce vote » (13/10/2026 au 24/12/2026). Retirée par le porteur : aucune carte à partager par vote ni par élu,
 * elle servirait de tract. Un lien déjà partagé mène au vote lui-même. */
import { Redirect } from "expo-router";
import { useTheme } from "../lib/themeChoix";

export default function Partager() {
  useTheme();
  return <Redirect href="/vote" />;
}
