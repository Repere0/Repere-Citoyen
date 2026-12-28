/* SQUELETTES : des blocs gris qui battent pendant un chargement, a la place d'un
   simple texte « Chargement ». Le lecteur d'ecran lit une seule fois « Chargement en
   cours » ; les blocs eux-memes sont masques. Mouvement reduit : blocs fixes.
   24/12/2026 (porteur, P3) : rien ne se voit avant ATTENTE ms. Un chargement plus court ne fait plus clignoter de gris ; la place, elle,
   est tenue tout de suite, pour que la page ne saute pas. */
import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import { couleurs, PAS, RAYON } from "../lib/theme";
import { useMouvementReduit } from "./mouvement";

export const ATTENTE = 400;

export function Squelette({ hauteur = 64 }: { hauteur?: number }) {
  const reduit = useMouvementReduit();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduit) { const t = setTimeout(() => v.setValue(0.6), ATTENTE); return () => clearTimeout(t); }
    const boucle = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 0.5, duration: 700, useNativeDriver: false }),
      Animated.timing(v, { toValue: 0.8, duration: 700, useNativeDriver: false }),
    ]));
    const t = setTimeout(() => { v.setValue(0.8); boucle.start(); }, ATTENTE);
    return () => { clearTimeout(t); boucle.stop(); };
  }, [reduit, v]);
  return (
    <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID="squelette"
      style={{ height: hauteur, borderRadius: RAYON.bloc, backgroundColor: couleurs.trait, opacity: v }} />
  );
}

export function SquelettesListe({ n = 4, hauteur = 72 }: { n?: number; hauteur?: number }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Chargement en cours" style={{ gap: PAS * 2 }}>
      {Array.from({ length: n }, (_, i) => <Squelette key={i} hauteur={hauteur} />)}
    </View>
  );
}
