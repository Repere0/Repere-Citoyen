import { useTheme } from "../lib/themeChoix";
import { PageEngagement } from "../ui/engagement-differe";

export default function Manifeste() {
  useTheme();
  return <PageEngagement cle="manifeste" />;
}
