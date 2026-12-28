/* ENTREE D'UN ECRAN : un fondu et une remontee de 8 px, 180 ms (porteur, 26/12/2026 ; 12 px et 280 ms avant),
   une seule fois au montage. Le mouvement reduit (Reglages > Accessibilite) le
   supprime : le contenu est affiche d'emblee. */
import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Easing, type StyleProp, type ViewStyle } from "react-native";
import { COURBE, DUREE, PAS } from "../lib/theme";
import { useMouvementReduit } from "./mouvement";

/* « delai » : décale l'apparition (cartes en cascade, 40 ms entre deux cartes). */
export function Entree({ children, style, delai = 0, montee = PAS * 2, duree = DUREE.entree }: { children: ReactNode; style?: StyleProp<ViewStyle>; delai?: number; montee?: number; duree?: number }) {
  const reduit = useMouvementReduit();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduit) { v.setValue(1); return; }
    const a = Animated.timing(v, { toValue: 1, duration: duree, delay: delai, easing: Easing.bezier(...COURBE), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [reduit, v, delai, duree]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [montee, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/* LE CONTENU D'UN ONGLET : un fondu de 150 ms quand `cle` change, sans deplacement ; rien au premier affichage de la page (l'ecran a deja le sien). */
export function FonduOnglet({ cle, children, style }: { cle: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const premiere = useRef(cle);
  if (premiere.current === cle) return <Animated.View style={style}>{children}</Animated.View>;
  premiere.current = "";
  return <Entree key={cle} montee={0} duree={DUREE.onglet} style={style}>{children}</Entree>;
}
