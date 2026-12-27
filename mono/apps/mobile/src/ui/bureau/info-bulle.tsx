/* L'INFO-BULLE (porteur, 03/12/2026, décision 9) : une petite icône « i » à côté d'un terme technique ; au SURVOL de la
 * souris (et au focus du clavier, pour qui n'a pas de souris), une bulle donne la définition du dictionnaire citoyen.
 * Jamais de définition inventée : un mot absent du dictionnaire n'a pas de bulle. Ordinateur seulement (le téléphone
 * garde « En clair », au toucher). « texte » : une bulle qui n'est pas une définition (aperçu d'un élu, 03/12/2026). */
import { enfonce } from "../mouvement";
import Ionicons from "@expo/vector-icons/Ionicons";
import { definition } from "@repere/core";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Platform, Pressable, Text, View } from "react-native";
/* react-dom est fourni par Expo pour le web ; ses types ne sont pas installés (aucune dépendance ajoutée). */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { createPortal } = require("react-dom") as { createPortal: (n: ReactNode, c: Element) => ReactNode };
import { couleurs, PAS, RAYON, TYPO } from "../../lib/theme";
import { OMBRE } from "../../lib/theme";

/* 10/12/2026 (porteur, capture 04) : la bulle était posée en absolu DANS sa colonne : les blocs suivants la
   recouvraient (texte mêlé au graphique) et la colonne la coupait à droite. Elle est désormais rendue au niveau de la page
   (portail, position fixe), sous l'icône, ou au-dessus quand la place manque en bas, et jamais hors de l'écran. */
const LARGEUR = 300;
type Place = { top: number; left: number; dessus: boolean };
function placer(el: Element | null): Place | null {
  if (!el || typeof window === "undefined") return null;
  const r = el.getBoundingClientRect();
  const left = Math.max(8, Math.min(r.left, window.innerWidth - LARGEUR - 8));
  const dessus = r.bottom + 180 > window.innerHeight && r.top > 200;
  return { top: dessus ? r.top - PAS : r.bottom + PAS, left, dessus };
}

export function InfoBulle({ mot, texte, children }: { mot?: string; texte?: string; children?: ReactNode }) {
  const [ouverte, setOuverteBrut] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const ancre = useRef<unknown>(null);
  const setOuverte = (f: boolean | ((o: boolean) => boolean)) => setOuverteBrut(o => {
    const v = typeof f === "function" ? f(o) : f;
    if (v) setPlace(placer(ancre.current as unknown as Element));
    return v;
  });
  /* Position fixe : au défilement, la bulle se ferme au lieu de rester à l'ancienne place. */
  useEffect(() => {
    if (!ouverte || typeof window === "undefined") return undefined;
    const fermer = () => setOuverteBrut(false);
    window.addEventListener("scroll", fermer, true);
    return () => window.removeEventListener("scroll", fermer, true);
  }, [ouverte]);
  const def = mot ? (definition(mot) as { titre: string; corps: string } | null) : null;
  const contenu = def ? `${def.titre} : ${def.corps}` : texte;
  if (!contenu) return <>{children}</>;
  return (
    <View ref={ancre as never} style={{ position: "relative", maxWidth: "100%", flexDirection: "row", alignItems: "center" }}>
      <Pressable onHoverIn={() => setOuverte(true)} onHoverOut={() => setOuverte(false)} onFocus={() => setOuverte(true)} onBlur={() => setOuverte(false)}
        accessibilityRole={children ? undefined : "button"} accessibilityLabel={children ? undefined : `Définition : ${contenu}`} testID="info-bulle"
        onPress={() => setOuverte(o => !o)}
        style={({ pressed }) => [{ flexShrink: 1, flexDirection: "row", alignItems: "center", gap: PAS },
          /* 27/12/2026 (WCAG 2.5.8) : 24 px au moins, au lieu de 16 x 17 ; la marge négative garde la hauteur de la ligne. */
          children ? null : { width: 24, height: 24, justifyContent: "center", marginVertical: -4 }, pressed && enfonce(true)]}>
        {children}
        {children ? null : <Ionicons name="information-circle-outline" size={16} color={couleurs.accent} accessible={false} importantForAccessibility="no" />}
      </Pressable>
      {ouverte && place && Platform.OS === "web" && typeof document !== "undefined" ? createPortal(
        <View testID="info-bulle-texte" accessibilityLiveRegion="polite" pointerEvents="none"
          style={{ position: "fixed" as never, top: place.top, left: place.left, zIndex: 1000, width: LARGEUR, padding: PAS * 3, borderRadius: RAYON.bloc - 4,
            transform: place.dessus ? [{ translateY: "-100%" as never }] : undefined,
            backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.accent, ...OMBRE }}>
          <Text style={[TYPO.note, { color: couleurs.encre }]}>{contenu}</Text>
        </View>, document.body) : null}
    </View>
  );
}
