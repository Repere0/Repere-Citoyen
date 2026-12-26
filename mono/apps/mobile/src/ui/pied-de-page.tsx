/* LE PIED DE PAGE (porteur, 09/12/2026, hotfix premium : « les liens flottent dans le vide et prennent une place
   folle »). Une bordure fine au-dessus, une seule ligne : « Signaler une erreur » à gauche, « Copier le lien » à
   droite (web). Passe à la ligne si l'écran est étroit. */
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, usePathname } from "expo-router";
import { CIBLE, couleurs, PAS, TYPO } from "../lib/theme";
import type { Signalement } from "../lib/pied";
import { LienSignaler } from "./contact";
import { enfonce } from "./mouvement";
import { BoutonCopierLien } from "./partage/partager-texte";

/* 25/12/2026 (porteur) : les textes qui engagent Repère, au bas de chaque page. Deux exceptions, tenues à une hauteur : l'accueil
   du téléphone (1 280 px, ADR 0026, 6 px de marge) et le quiz (sans défiler). On les y trouve par Réglages. */
export const TEXTES_PIED = [
  { chemin: "/manifeste", texte: "Manifeste", ouvrir: () => router.push("/manifeste") },
  { chemin: "/charte-de-refus", texte: "Nos refus", ouvrir: () => router.push("/charte-de-refus") },
  { chemin: "/neutralite-2027", texte: "Neutralité 2027", ouvrir: () => router.push("/neutralite-2027") },
];
export function LiensTextes() {
  const ici = usePathname();
  return (
    <View role="group" aria-label="Les engagements de Repère" testID="liens-textes" style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 6 }}>
      {TEXTES_PIED.map(l => (
        <Pressable key={l.chemin} onPress={l.ouvrir} accessibilityRole="link" accessibilityLabel={l.texte} aria-current={ici === l.chemin ? "page" : undefined}
          style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
          <Text style={[TYPO.note, { color: couleurs.lien }]}>{l.texte}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function PiedDePage({ signalement }: { signalement: Signalement | null }) {
  const chemin = usePathname();
  return (
    <View>
    <View testID="pied-de-page" style={{ marginTop: PAS * 3, paddingTop: PAS * 1, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: couleurs.trait,
      flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: PAS * 4 }}>
      {/* 26/12/2026 : un signalement possible au bas de CHAQUE page, comme /correction le promet ; sans donnée précise, le nom de la page. */}
      <LienSignaler {...(signalement ?? { contexte: `la page ${chemin === "/" ? "d'accueil" : chemin}`, donnee: `Page : ${chemin}` })} />
      <BoutonCopierLien compact />
    </View>
    <LiensTextes />
    </View>
  );
}
