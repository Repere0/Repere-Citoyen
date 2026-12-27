import { useTheme } from "../lib/themeChoix";
import { PageEngagement } from "../ui/engagements";

export default function CharteDeRefus() {
  useTheme();
  return <PageEngagement cle="charte-de-refus" />;
}
