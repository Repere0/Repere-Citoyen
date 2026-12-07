import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { resumeAffichable, resumePour } from "@repere/core";
import { couleurs, CIBLE, PAS, RAYON, TYPO } from "../lib/theme";
import { useResumesClairs } from "./resume-clair";

/* Compagnon d'explication : il ne montre que les résumés déjà validés par une personne.
   Il n'effectue aucune requête et n'envoie aucune donnée. */
export default function MascotteRepere({ dossier, scrutin }: { dossier?: string | null; scrutin?: string | number | null }) {
  const [ouvert, setOuvert] = useState(false);
  const [mouvementReduit, setMouvementReduit] = useState<boolean | null>(null);
  const insets = useSafeAreaInsets();
  const index = useResumesClairs();
  const clignement = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let vivant = true;
    AccessibilityInfo.isReduceMotionEnabled().then(v => { if (vivant) setMouvementReduit(v); }).catch(() => {});
    const abonnement = AccessibilityInfo.addEventListener("reduceMotionChanged", setMouvementReduit);
    return () => { vivant = false; abonnement.remove(); };
  }, []);

  useEffect(() => {
    clignement.setValue(1);
    if (mouvementReduit !== false) return;
    const animation = Animated.loop(Animated.sequence([
      Animated.delay(4200),
      Animated.timing(clignement, { toValue: 0.12, duration: 90, useNativeDriver: true }),
      Animated.timing(clignement, { toValue: 1, duration: 110, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [clignement, mouvementReduit]);

  const candidate = resumePour(index, { dossier, scrutin }) as Parameters<typeof resumeAffichable>[0];
  const resume = resumeAffichable(candidate) as { texte: string } | null;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", right: PAS * 4, bottom: insets.bottom + PAS * 3, zIndex: 100, alignItems: "flex-end", gap: PAS * 2 }}>
      {ouvert ? (
        <View testID="mascotte-message" accessibilityLiveRegion="polite"
          style={{ width: 280, maxWidth: "90%", padding: PAS * 4, gap: PAS * 2, borderRadius: RAYON.carte, borderWidth: 1, borderColor: couleurs.trait, backgroundColor: couleurs.carte, shadowColor: couleurs.sourd, shadowOpacity: 0.18, shadowRadius: 12, elevation: 8 }}>
          <Text style={TYPO.corps}>Bonjour, je suis Repère. Tu veux que je t'explique ce texte ?</Text>
          <Text style={TYPO.note}>{resume?.texte ?? "Je n'ai pas encore d'explication pour ce texte, mais je travaille dessus !"}</Text>
        </View>
      ) : null}
      <Pressable testID="mascotte-repere" onPress={() => setOuvert(v => !v)} accessibilityRole="button"
        accessibilityLabel={ouvert ? "Fermer Repère" : "Ouvrir Repère, compagnon d'explication"}
        accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert}
        style={({ pressed }) => ({ minWidth: CIBLE + 8, minHeight: CIBLE + 8, borderRadius: (CIBLE + 8) / 2, borderWidth: 1, borderColor: couleurs.trait, backgroundColor: couleurs.carte, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.82 : 1, elevation: 6 })}>
        <View accessible={false} importantForAccessibility="no" style={{ width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: couleurs.encre, alignItems: "center", justifyContent: "center" }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: couleurs.sourd, alignItems: "center", justifyContent: "center" }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: couleurs.encre, alignItems: "center", justifyContent: "center" }}>
              <Animated.View style={{ width: 4, height: 2, borderRadius: 2, backgroundColor: couleurs.carte, transform: [{ scaleY: clignement }] }} />
            </View>
          </View>
        </View>
      </Pressable>
    </View>
  );
}
