/* « À PROPOS » — 30/10/2026. Ce qu'est Repère, sans compte ni promesse qui ne se tient pas.
 * Le contact n'apparaît que si EXPO_PUBLIC_CONTACT_EMAIL est défini au moment du build
 * (décision D2 du porteur) : aucune adresse n'est écrite dans le code. */
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { useBasSur } from "../ui/page";
import { ScrollView, Text } from "react-native";
import { Stack, router } from "expo-router";
import { couleurs, PAS, TYPO } from "../lib/theme";
import { Bouton, Carte } from "../lib/composants";
import { Logo } from "../ui/logo";
import { niveauTitre } from "../ui/titre";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { LiensTextes } from "../ui/pied-de-page";
import { useTheme } from "../lib/themeChoix";

const CONTACT = process.env.EXPO_PUBLIC_CONTACT_EMAIL;
const CORPS_AVIS = "Ce que j'ai aimé :\n\nCe qui m'a gêné :\n\nUne idée :\n";

export default function APropos() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const bas = useBasSur();
  return (
    <ScrollView role="main" {...MARQUE_DEFILEMENT} style={{ flex: 1, backgroundColor: couleurs.sol }} contentContainerStyle={{ padding: PAS * 4, paddingBottom: bas, gap: PAS * 4 }}>
      <Stack.Screen options={{ title: "À propos" }} />
      <Logo size={96} />
      <Text style={TYPO.question} {...niveauTitre(1)}>Repère</Text>
      <Text style={TYPO.corps}>L'application qui vous raccroche à votre citoyenneté française.</Text>
      <Carte>
        <Text style={TYPO.corps}>Repère montre ce qui se décide et ce qui se dépense dans votre commune, à partir de données publiques.</Text>
        <Text style={TYPO.corps}>Chaque chiffre porte sa source officielle et sa date de mise à jour.</Text>
        <Text style={TYPO.corps}>Aucun compte, aucun traceur. Repère ne prend pas parti : il donne l'information, sans dire quoi en penser.</Text>
      </Carte>
      <Carte titre="Licences">
        <Text style={TYPO.note}>Textes éditoriaux : CC BY-SA 4.0 (attribution + partage à l'identique). Données : leur licence d'origine, indiquée sur chaque source.</Text>
        <Text style={TYPO.note}>Code : AGPL-3.0.</Text>
      </Carte>
      {CONTACT ? (
        <>
          <Bouton texte="Signaler un bug" onPress={() => ouvrirLien(`mailto:${CONTACT}?subject=${encodeURIComponent("Bug Repère")}`)} discret />
          <Bouton texte="Donner mon avis" onPress={() => ouvrirLien(`mailto:${CONTACT}?subject=${encodeURIComponent("Feedback Repère")}&body=${encodeURIComponent(CORPS_AVIS)}`)} discret />
        </>
      ) : (
        <Text style={TYPO.note}>Cette version de Repère n'a pas d'adresse de contact.</Text>
      )}
      <Bouton texte="Kit média : chiffres, méthode, limites" onPress={() => router.push("/kit-media")} discret />
      <Bouton texte="Politique de confidentialité" onPress={() => router.push("/confidentialite")} discret />
      <LiensTextes />
    </ScrollView>
  );
}
