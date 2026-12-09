/* CETTE SEMAINE (porteur, 09/12/2026, lot 2 de la V2) : le briefing de la semaine, sur son écran, ouvert depuis le
   bandeau en tête de l'accueil du téléphone (22 h 10) et depuis le Calendrier. */
import { router, Stack } from "expo-router";
import { LienFleche } from "../ui/liens-premium";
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
        {/* 09/12/2026 (porteur, 22 h 10) : le Repère du jour a quitté le haut de l'accueil du téléphone ; il reste à un geste
            d'ici (et en tête de la page Commune sur l'ordinateur). */}
        <LienFleche testID="lien-repere-du-jour" texte="Le Repère du jour" onPress={() => router.push("/repere-du-jour")} />
      </Page>
    )} />
  );
}
