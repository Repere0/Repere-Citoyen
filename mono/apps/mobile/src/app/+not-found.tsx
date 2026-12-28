/* UNE ADRESSE INCONNUE (porteur, 28/12/2026). Mesuré en production : un lien cassé restait sur l'écran d'ouverture, noir, sans issue.
 * La page dit ce qui se passe et mène aux cinq onglets et à la recherche. Le serveur répond bien 404 (scripts/cloudflare.mjs). */
import { Text, View } from "react-native";
import { router, Stack } from "expo-router";
import { LIBELLES } from "@repere/core";
import { PAS, TYPO } from "../lib/theme";
import { GroupeLiens, LienFleche } from "../ui/liens-premium";
import { Page } from "../ui/page";
import { niveauTitre } from "../ui/titre";
import { useBureau } from "../lib/bureau";
import { useTheme } from "../lib/themeChoix";

export default function AdresseInconnue() {
  useTheme();
  const { bureau } = useBureau();
  /* Sur ordinateur, /finances sans détail renvoie sur « Ma commune ». */
  const budget = () => router.replace(bureau ? { pathname: "/finances", params: { detail: "1" } } : "/finances");
  return (
    <Page sansDate colonnes={false}>
      <Stack.Screen options={{ title: "Page introuvable" }} />
      <View testID="page-introuvable" style={{ gap: PAS * 4 }}>
        <Text style={TYPO.question} {...niveauTitre(1)}>Page introuvable</Text>
        <Text style={TYPO.corps}>Cette page n'existe pas ou a été déplacée. Vérifiez l'adresse, ou reprenez d'ici.</Text>
        <GroupeLiens testID="suites-introuvable">
          <LienFleche icone="search-outline" texte="Rechercher" onPress={() => router.replace("/recherche")} />
          <LienFleche icone="home-outline" texte="Accueil" onPress={() => router.replace("/")} />
          <LienFleche icone="location-outline" texte={LIBELLES.maCommune} onPress={() => router.replace("/chez-vous")} />
          <LienFleche icone="business-outline" texte={LIBELLES.qui} onPress={() => router.replace("/qui-decide")} />
          <LienFleche icone="wallet-outline" texte={LIBELLES.finances} onPress={budget} />
          <LienFleche icone="calendar-outline" texte={LIBELLES.calendrierOnglet} onPress={() => router.replace("/a-venir")} />
          <LienFleche icone="apps-outline" texte={LIBELLES.outils} onPress={() => router.replace("/outils")} />
        </GroupeLiens>
      </View>
    </Page>
  );
}
