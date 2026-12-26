/* LES DÉLIBÉRATIONS DE LA COMMUNE (porteur, 09/12/2026) : l'écran dédié, ouvert depuis la carte de l'accueil du
   téléphone. Liste, recherche et thèmes (ui/deliberations.tsx) ; le paquet du département est déjà en mémoire. */
import { router, Stack, useLocalSearchParams } from "expo-router";
import { de } from "@repere/core";
import { VoirAussi } from "../ui/voir-aussi";
import { useSelection } from "../lib/selection";
import { useTheme } from "../lib/themeChoix";
import { AvecDonnees, Page, Question } from "../ui/page";
import { DeliberationsRecentes, useQuestionDeliberations } from "../ui/deliberations";

function Titre({ insee, dep, nom }: { insee: string; dep: string; nom: string }) {
  return <Question etiquette={nom} question={useQuestionDeliberations(insee, dep)} />;
}

export default function DeliberationsEcran() {
  useTheme();
  const { choix } = useSelection();
  const { q } = useLocalSearchParams<{ q?: string }>();
  return (
    <AvecDonnees rendu={r => (
      <Page>
        <Stack.Screen options={{ title: "Délibérations" }} />
        <Titre insee={choix?.insee ?? ""} dep={r.d.dep} nom={r.d.nomCommune} />
        {choix ? <DeliberationsRecentes insee={choix.insee} dep={r.d.dep} nom={r.d.nomCommune} saisieInitiale={q ?? ""} ecran /> : null}
        <VoirAussi suites={[
          { icone: "wallet-outline", texte: `Le budget ${de(r.d.nomCommune)}`, aller: () => router.push({ pathname: "/finances", params: { detail: "1" } }) },
          { icone: "people-outline", texte: `Le maire et le conseil municipal ${de(r.d.nomCommune)}`, aller: () => router.push({ pathname: "/qui-decide", params: { niveau: "ville" } }) },
        ]} />
      </Page>
    )} />
  );
}
