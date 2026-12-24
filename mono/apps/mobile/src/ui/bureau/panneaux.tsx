/* LES ÉCRANS DU BUREAU EN PANNEAUX (Grande refonte desktop, porteur, 03/12/2026).
 *
 * Sur ordinateur (1 024 px et plus), un écran clé ne défile plus : il occupe la hauteur de la fenêtre, découpé en
 * colonnes ; une colonne trop longue (liste de votes, d'actualités) défile DANS son panneau. Zone de contenu fluide,
 * 1 600 px au plus (porteur). Sous 1 024 px, ces composants ne sont jamais rendus : l'écran mobile reste tel quel. */
import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { MARQUE_DEFILEMENT } from "../../lib/defilement-ios";
import { couleurs, PAS, RAYON } from "../../lib/theme";
import { CARTE } from "../../lib/bureau";
import { useTheme } from "../../lib/themeChoix";

/* Le filet des cartes du clair de l'ordinateur (porteur, 08/12/2026) : 1 px, couleurs.trait, aucun en sombre. */
export function useFiletCarte(): object {
  const { mode } = useTheme();
  return mode === "clair" ? { borderWidth: 1, borderColor: couleurs.trait } : {};
}

export const LARGEUR_MAX_BUREAU = 1600;

/* « defile » (porteur, 10/12/2026 : jamais de barre de défilement dans une carte) : la PAGE défile si un accordéon
   ouvert dépasse la fenêtre ; les panneaux « statiques » y prennent la hauteur de leur contenu. */
export function EcranBureau({ children, testID = "page-bureau", defile = false }: { children: ReactNode; testID?: string; defile?: boolean }) {
  useTheme();
  const contenu = { width: "100%" as const, maxWidth: LARGEUR_MAX_BUREAU, alignSelf: "center" as const, paddingHorizontal: PAS * 8, paddingTop: PAS * 4, paddingBottom: PAS * 6, gap: PAS * 4 };
  if (defile) return (
    <ScrollView role="main" {...MARQUE_DEFILEMENT} testID={testID} style={{ flex: 1, minHeight: 0, backgroundColor: couleurs.sol }}>
      <View style={contenu}>{children}</View>
    </ScrollView>
  );
  return (
    <View role="main" testID={testID} style={{ flex: 1, minHeight: 0, backgroundColor: couleurs.sol }}>
      <View style={[contenu, { flex: 1, minHeight: 0 }]}>
        {children}
      </View>
    </View>
  );
}

/* Des colonnes côte à côte, aux parts données (30/40/30 → [3, 4, 3]) ; elles prennent toute la hauteur restante. */
export function Colonnes({ parts, children, testID }: { parts: number[]; children: ReactNode[]; testID?: string }) {
  return (
    <View testID={testID} style={{ flex: 1, minHeight: 0, flexDirection: "row", gap: PAS * 6 }}>
      {children.map((c, i) => (
        <View key={i} testID={`colonne-${i + 1}`} style={{ flex: parts[i] ?? 1, flexBasis: 0, minWidth: 0, minHeight: 0 }}>{c}</View>
      ))}
    </View>
  );
}

/* Un panneau : une surface qui défile seule quand son contenu dépasse. « nu » : sans fond de carte.
   « statique » (10/12/2026) : jamais de défilement interne, la hauteur du contenu (dans un EcranBureau « defile »). */
export function Panneau({ children, testID, nu = false, statique = false }: { children: ReactNode; testID?: string; nu?: boolean; statique?: boolean }) {
  const filet = useFiletCarte();
  if (statique) return (
    <View {...(nu ? {} : CARTE)} testID={testID} style={[{ padding: nu ? 0 : PAS * 6, gap: PAS * 4 }, !nu && { backgroundColor: couleurs.carte, borderRadius: RAYON.carte, ...filet }]}>
      {children}
    </View>
  );
  return (
    <ScrollView {...MARQUE_DEFILEMENT} {...(nu ? {} : CARTE)} testID={testID} style={[{ flex: 1, minHeight: 0 }, !nu && { backgroundColor: couleurs.carte, borderRadius: RAYON.carte, ...filet }]}
      contentContainerStyle={{ padding: nu ? 0 : PAS * 6, gap: PAS * 4 }}>
      {children}
    </ScrollView>
  );
}
