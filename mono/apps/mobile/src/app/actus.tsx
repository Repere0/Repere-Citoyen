/* L'ancienne page « Actualités », retirée par le porteur le 26/12/2026 : huit textes choisis à la main, le dernier du 14 août. Un lien déjà partagé mène au
 * Parlement, où tous les scrutins publics sont rangés par date. */
import { Redirect } from "expo-router";
import { useTheme } from "../lib/themeChoix";

export default function Actus() {
  useTheme();
  return <Redirect href="/scrutins" />;
}
