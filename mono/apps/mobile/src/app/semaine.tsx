/* CETTE SEMAINE (porteur, 09/12/2026, lot 2 de la V2) : le briefing de la semaine, sur son écran, ouvert depuis le
   Calendrier. L'accueil du téléphone n'a plus la place (2 écrans au plus, 4 px de marge à Melun) : voir la PR. */
import { Stack } from "expo-router";
import { useSelection } from "../lib/selection";
import { useTheme } from "../lib/themeChoix";
import { AvecDonnees, Page, Question } from "../ui/page";
import { BriefingHebdo } from "../ui/BriefingHebdo";

export default function SemaineEcran() {
  useTheme();
  const { choix } = useSelection();
  return (
    <AvecDonnees rendu={r => (
      <Page>
        <Stack.Screen options={{ title: "Cette semaine" }} />
        <Question etiquette={r.d.nomCommune} question="Ce qui a été publié ces 7 derniers jours" />
        <BriefingHebdo insee={choix ? choix.insee : null} dep={r.d.dep || null} />
      </Page>
    )} />
  );
}
