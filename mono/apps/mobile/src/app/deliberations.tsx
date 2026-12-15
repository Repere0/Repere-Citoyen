/* LES DÉLIBÉRATIONS DE LA COMMUNE (porteur, 09/12/2026) : l'écran dédié, ouvert depuis la carte de l'accueil du
   téléphone. Liste, recherche et thèmes (ui/deliberations.tsx) ; le paquet du département est déjà en mémoire. */
import { Stack, useLocalSearchParams } from "expo-router";
import { useSelection } from "../lib/selection";
import { useTheme } from "../lib/themeChoix";
import { AvecDonnees, Page, Question } from "../ui/page";
import { DeliberationsRecentes } from "../ui/deliberations";

export default function DeliberationsEcran() {
  useTheme();
  const { choix } = useSelection();
  const { q } = useLocalSearchParams<{ q?: string }>();
  return (
    <AvecDonnees rendu={r => (
      <Page>
        <Stack.Screen options={{ title: "Délibérations" }} />
        <Question etiquette={r.d.nomCommune} question="Ce qu'a voté le conseil municipal" />
        {choix ? <DeliberationsRecentes insee={choix.insee} dep={r.d.dep} nom={r.d.nomCommune} saisieInitiale={q ?? ""} /> : null}
      </Page>
    )} />
  );
}
