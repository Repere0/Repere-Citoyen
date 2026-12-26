/* LA QUESTION DU PRÉNOM, À LA DEMANDE (14/11/2026, ADR 0011 ; 26/12/2026, ADR 0042 : plus jamais avant l'accueil).
 *
 * Ouverte par Réglages ou par « Personnaliser » (lien partagé), jamais d'elle-même. « Pas de prénom » ne garde AUCUN prénom, seulement que
 * la question a sa réponse (prenomRepondu, ADR 0017). Les réglages déjà gardés ne sont pas remis à zéro. Le prénom reste sur l'appareil,
 * jamais transmis (invariant 2) ; ce qui n'est pas un prénom n'est pas gardé. */
import { useEffect, useRef, useState } from "react";
import { Animated, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { nettoyerPrenom, PRENOM_MAX, PROFIL_DEFAUT } from "@repere/core";
import { MODE_INITIAL, useProfil } from "../lib/profil";
import { ACCENTS, CIBLE, couleurs, PAS, PLAFOND_TEXTE, POLICE, RAYON, TYPO } from "../lib/theme";
import { TRAIT_FORT } from "../lib/palette";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { enfonce, useApparition } from "./mouvement";
import { niveauTitre } from "./titre";

export function Bienvenue() {
  const { enregistrer, profil } = useProfil();
  const marges = useSafeAreaInsets();
  const [saisie, setSaisie] = useState("");
  const apparition = useApparition();
  /* La sortie : un fondu de 260 ms vers l'étape 2 ; aucun mouvement si le lecteur a réduit les animations. */
  const sortie = useRef(new Animated.Value(1)).current;
  /* Bench du 08/12/2026 : le clavier cachait « Commencer ». Premier correctif (#90) : défiler au keyboardDidShow ; sur
     un vrai Pixel 7 (Léa, run 48109549368) le bouton restait à moitié caché : le défilement partait avant que la page
     ait sa nouvelle hauteur. Désormais, sur Android, la hauteur réelle du clavier s'ajoute sous le contenu, puis
     l'étape défile quand la mise en page est faite (onContentSizeChange). Sur iOS, KeyboardAvoidingView suffit. */
  const defilement = useRef<{ scrollToEnd: (o?: { animated?: boolean }) => void } | null>(null);
  const [clavier, setClavier] = useState(0);
  const clavierOuvert = useRef(false);
  useEffect(() => {
    const ouvert = Keyboard.addListener("keyboardDidShow", e => {
      clavierOuvert.current = true;
      if (Platform.OS === "android") setClavier(e.endCoordinates.height);
      setTimeout(() => defilement.current?.scrollToEnd({ animated: true }), 50);
    });
    const ferme = Keyboard.addListener("keyboardDidHide", () => { clavierOuvert.current = false; setClavier(0); });
    return () => { ouvert.remove(); ferme.remove(); };
  }, []);
  const prenom = nettoyerPrenom(saisie);
  /* Une saisie non vide que la règle refuse (chiffres, signes) : on le dit, on ne la garde pas en silence. */
  const refuse = saisie.trim().length > 0 && !prenom;

  const terminer = (p: string) => {
    /* Rien d'autre que le prénom et la réponse ne change. Dès qu'ils sont gardés, la coquille retire cet écran. */
    const garder = () => enregistrer({ ...(profil ?? { ...PROFIL_DEFAUT, mode: MODE_INITIAL }), prenom: p, prenomRepondu: true } as Parameters<typeof enregistrer>[0]);
    if (profil?.animationsReduites) return garder();
    Animated.timing(sortie, { toValue: 0, duration: 260, useNativeDriver: Platform.OS !== "web" }).start(() => garder());
  };

  const bouton = (texte: string, etiquette: string, action: () => void, id?: string) => (
    <Pressable onPress={action} accessibilityRole="button" accessibilityLabel={etiquette} testID={id}
      style={({ pressed }) => ({ minHeight: CIBLE + 12, paddingVertical: PAS * 3, paddingHorizontal: PAS * 6, borderRadius: RAYON.pastille, alignItems: "center", justifyContent: "center", backgroundColor: ACCENTS.autorite, ...enfonce(pressed) })}>
      {/* ADR 0019 : le libellé ne déborde plus du bouton au plus grand texte ; le bouton grandit avec lui. */}
      <Text maxFontSizeMultiplier={PLAFOND_TEXTE.actionCritique} style={{ fontSize: 20, fontFamily: POLICE.section, textAlign: "center", color: ACCENTS.surAutorite }}>{texte}</Text>
    </Pressable>
  );
  const discret = (texte: string, etiquette: string, action: () => void) => (
    <Pressable onPress={action} accessibilityRole="button" accessibilityLabel={etiquette}
      style={({ pressed }) => ({ minHeight: CIBLE, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
      <Text style={[TYPO.note, { color: couleurs.sourd, fontFamily: POLICE.texteGras }]}>{texte}</Text>
    </Pressable>
  );
  const champ = (
    <TextInput value={saisie} onChangeText={setSaisie} maxLength={PRENOM_MAX} autoCapitalize="words" autoCorrect={false} autoComplete="given-name"
      returnKeyType="done" onSubmitEditing={() => terminer(prenom)} placeholder="Votre prénom (facultatif)" placeholderTextColor={couleurs.sourd}
      accessibilityLabel="Votre prénom, facultatif"
      style={{ minHeight: CIBLE + 12, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: refuse ? couleurs.encre : TRAIT_FORT, backgroundColor: couleurs.carte,
        paddingHorizontal: PAS * 6, fontSize: 20, fontFamily: POLICE.titre, color: couleurs.encre, textAlign: "center" }} />
  );
  const aide = (
    <Text style={[TYPO.note, { textAlign: "center" }]} accessibilityLiveRegion="polite">
      {refuse ? "Un prénom : des lettres, un espace ou un trait d'union. Il ne sera pas gardé tel quel." : "Il reste sur cet appareil et n'est jamais envoyé. Vous pourrez le changer dans Réglages."}
    </Text>
  );

  return (
    /* Bench du 08/12/2026 (Léa, Android) : le clavier cachait le champ et « Commencer ». Android bord à bord (SDK 53+)
       n'a plus adjustResize : « padding » sur les deux plateformes, et le contenu DÉFILE quand il ne tient plus. */
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: couleurs.sol }}>
      <ScrollView {...MARQUE_DEFILEMENT} ref={defilement as never} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingBottom: clavier }} style={{ flex: 1 }}
        onContentSizeChange={() => { if (clavierOuvert.current) defilement.current?.scrollToEnd({ animated: true }); }}>
      <Animated.View testID="bienvenue-prenom" style={{ flexGrow: 1, paddingHorizontal: PAS * 6, paddingTop: marges.top + PAS * 6, paddingBottom: marges.bottom + PAS * 6,
        justifyContent: "center", gap: PAS * 6, maxWidth: 520, width: "100%", alignSelf: "center",
        opacity: Animated.multiply(apparition, sortie), transform: [{ translateY: apparition.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
            <View style={{ alignItems: "center", gap: PAS * 4 }}>
              <Text style={[TYPO.affiche, { textAlign: "center" }]} {...niveauTitre(1)}>Comment doit-on vous appeler ?</Text>
            </View>
            <View style={{ gap: PAS * 2 }}>
              {champ}
              {aide}
            </View>
            <View style={{ gap: PAS * 2 }}>
              {bouton("Continuer", "Continuer", () => terminer(prenom), "continuer-1")}
              {discret("Pas de prénom", "Continuer sans prénom", () => terminer(""))}
            </View>
      </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
