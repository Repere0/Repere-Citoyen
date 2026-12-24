/* LA BIENVENUE, COMPOSANT (14/11/2026, ADR 0011 ; 23/11/2026, ADR 0012 ; 02/12/2026, onboarding en 3 étapes).
 *
 * 02/12/2026 (porteur, après son test sur téléphone) : l'onboarding redevient un parcours, en trois étapes :
 *   1. CET ÉCRAN, à la première ouverture de l'accueil : le logo, la promesse, « Comment doit-on vous appeler ? »
 *      (facultatif), « Commencer » ;
 *   2. l'accueil devient « Où habitez-vous ? » : une illustration et la recherche ; la commune choisie, Repère propose
 *      de la retenir (cartes/CarteMemoire.tsx) ;
 *   3. l'accueil, tableau de bord : « Bonjour », la commune, les quatre cartes.
 * Ouvert à la demande (Réglages, « Personnaliser » sur un lien partagé), le même écran pose la seule question du prénom.
 *
 * « Commencer » sans prénom ne garde AUCUN prénom, seulement que la question a sa réponse (prenomRepondu, ADR 0017) :
 * plus de « Citoyen ». Les réglages déjà gardés ne sont pas remis à zéro. Le prénom reste sur l'appareil, jamais
 * transmis (invariant 2) ; ce qui n'est pas un prénom n'est pas gardé. */
import { useEffect, useRef, useState } from "react";
import { Animated, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { nettoyerPrenom, PRENOM_MAX, PROFIL_DEFAUT } from "@repere/core";
import { MODE_INITIAL, useProfil } from "../lib/profil";
import { ACCENTS, CIBLE, couleurs, PAS, PLAFOND_TEXTE, POLICE, RAYON, TYPO } from "../lib/theme";
import { TRAIT_FORT } from "../lib/palette";
import { Logo } from "./logo";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { enfonce, useApparition } from "./mouvement";
import { niveauTitre } from "./titre";
import { useBureau } from "../lib/bureau";
import Ionicons from "@expo/vector-icons/Ionicons";

/* L'INTRODUCTION DE L'ORDINATEUR (porteur, 10/12/2026) : avant la question du prénom, la promesse et trois points clés.
   Ordinateur seul (≥ 1 024 px) ; le téléphone garde son parcours en trois étapes. Rien n'est gardé (invariant 2) :
   tant que la question du prénom n'a pas sa réponse, l'introduction revient. */
const POINTS: { icone: keyof typeof Ionicons.glyphMap; titre: string; texte: string }[] = [
  { icone: "business-outline", titre: "Qui décide chez vous", texte: "Le maire, l'intercommunalité, le département, la région et le Parlement, du plus proche au plus lointain." },
  { icone: "wallet-outline", titre: "Où va l'argent public", texte: "Le budget de votre commune, par habitant, d'après les comptes publiés." },
  { icone: "megaphone-outline", titre: "Ce que votent vos élus", texte: "Les scrutins de l'Assemblée nationale, la position de votre député écrite en toutes lettres." },
];

export function Bienvenue({ accueil = false }: { accueil?: boolean }) {
  const { enregistrer, profil } = useProfil();
  const { bureau } = useBureau();
  const [introVue, setIntroVue] = useState(false);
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
        {accueil && bureau && !introVue ? (
          <View testID="intro-bureau" style={{ gap: PAS * 8 }}>
            <View style={{ alignItems: "center", gap: PAS * 4 }}>
              <Logo size={72} />
              <Text testID="promesse" style={[TYPO.affiche, { textAlign: "center" }]} {...niveauTitre(1)}>La vie publique, près de chez vous.</Text>
              <Text style={[TYPO.corps, { textAlign: "center", color: couleurs.sourd }]}>Chaque information avec sa source officielle et sa date. Aucune opinion.</Text>
            </View>
            <View style={{ gap: PAS * 4 }}>
              {POINTS.map(p => (
                <View key={p.titre} testID="intro-point" style={{ flexDirection: "row", gap: PAS * 4, alignItems: "flex-start", padding: PAS * 4, borderRadius: RAYON.carte, backgroundColor: couleurs.carte }}>
                  <Ionicons name={p.icone} size={24} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
                  <View style={{ flex: 1, gap: PAS }}>
                    <Text style={[TYPO.reponse, { color: couleurs.encre }]} {...niveauTitre(2)}>{p.titre}</Text>
                    <Text style={TYPO.note}>{p.texte}</Text>
                  </View>
                </View>
              ))}
            </View>
            {bouton("Commencer", "Commencer", () => setIntroVue(true), "intro-commencer")}
          </View>
        ) : accueil ? (
          <>
            {/* ÉTAPE 1 : accueillir avant de demander. Le logo officiel, la promesse, puis une seule question, facultative. */}
            <View style={{ alignItems: "center", gap: PAS * 4 }}>
              <View testID="logo-bienvenue" style={{ padding: PAS * 4, borderRadius: 999, backgroundColor: couleurs.carte }}>
                <Logo size={88} />
              </View>
              <Text testID="promesse" maxFontSizeMultiplier={PLAFOND_TEXTE.grandTitre} style={[TYPO.affiche, { textAlign: "center" }]} {...niveauTitre(1)}>La vie publique, près de chez vous.</Text>
              <Text style={[TYPO.corps, { textAlign: "center", color: couleurs.sourd }]}>Qui décide dans votre commune, où va l'argent public, ce que votent vos élus. Chaque information avec sa source et sa date.</Text>
            </View>
            <View style={{ gap: PAS * 2 }}>
              <Text style={[TYPO.corps, { textAlign: "center", fontFamily: POLICE.titre, color: couleurs.encre }]} nativeID="question-prenom">Comment doit-on vous appeler ?</Text>
              {champ}
              {aide}
            </View>
            {bouton("Commencer", prenom ? `Commencer, en tant que ${prenom}` : "Commencer", () => terminer(prenom), "continuer-1")}
          </>
        ) : (
          <>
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
          </>
        )}
      </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
