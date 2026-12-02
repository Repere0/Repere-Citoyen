/* AUTOUR DE CHEZ VOUS — l'infographie de « Qui décide » (02/12/2026, porteur ; spec
 * claude/Repere_Spec_Refonte_Qui_Decide_Calendrier_02_12_2026.md).
 *
 * Cinq anneaux concentriques, en écho au logo de Repère : la commune au centre, puis l'intercommunalité, le département,
 * la région, le Parlement. PAS une pyramide : aucune collectivité n'exerce de tutelle sur une autre (article 72 de la
 * Constitution). Tous les anneaux ont la MÊME épaisseur : la taille ne dit que la distance, jamais l'importance
 * (invariant 3). Chaque anneau porte la couleur de son échelon, qui a déjà ce sens (invariant 7) ; aucune couleur de
 * parti. Le dessin est fait de vues (aucune bibliothèque) et caché au lecteur d'écran ; la légende, elle, est une liste
 * de cinq boutons qui montrent la carte d'un niveau. Les anneaux apparaissent du centre vers l'extérieur ; rien ne bouge
 * avec « Réduire les animations » (useApparition le respecte). */
import { Animated, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO, type Echelon } from "../lib/theme";
import { enfonce, useApparition } from "./mouvement";

const ORDRE: Echelon[] = ["ville", "agglo", "dept", "region", "france"];
const EPAISSEUR = 3;
const PAS_ANNEAU = 20;
const CENTRE = 56;

/* 02/12/2026 (V2) : chaque anneau porte son nom, posé sur son trait en haut du dessin, sur le fond de la page : on lit
   le niveau sans aller chercher la légende. Les noms s'échelonnent du centre vers l'extérieur, comme les anneaux. */
const NOMS: Record<Echelon, string> = { ville: "Commune", agglo: "Interco", dept: "Département", region: "Région", france: "Parlement" };

function Anneau({ e, rang, exterieur }: { e: Echelon; rang: number; exterieur: number }) {
  const apparition = useApparition(rang * 60);
  const diametre = CENTRE + (rang + 1) * PAS_ANNEAU * 2;
  return (
    <>
      <Animated.View testID="anneau" style={{ position: "absolute", width: diametre, height: diametre, borderRadius: diametre / 2,
        borderWidth: EPAISSEUR, borderColor: couleurs[e], opacity: apparition,
        transform: [{ scale: apparition.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }} />
      <Animated.Text testID="nom-anneau" style={{ position: "absolute", top: (exterieur - diametre) / 2 - 8, paddingHorizontal: 4,
        backgroundColor: couleurs.sol, color: couleurs.encre, fontSize: 12, lineHeight: 14, fontFamily: POLICE.texteGras, opacity: apparition }}>
        {NOMS[e]}
      </Animated.Text>
    </>
  );
}

export function CerclesPouvoirs({ niveaux, actif, choisir }: {
  niveaux: { echelon: Echelon; niveau: string; institution: string }[];
  actif: Echelon | null; choisir: (e: Echelon) => void;
}) {
  const exterieur = CENTRE + ORDRE.length * PAS_ANNEAU * 2;
  const presents = ORDRE.map(e => niveaux.find(n => n.echelon === e)).filter((n): n is NonNullable<typeof n> => !!n);
  return (
    <View testID="cercles-pouvoirs" style={{ gap: PAS * 3 }}>
      <View testID="dessin-anneaux" accessible={false} importantForAccessibility="no-hide-descendants"
        style={{ height: exterieur, alignItems: "center", justifyContent: "center" }}>
        {[...ORDRE].reverse().map(e => <Anneau key={e} e={e} rang={ORDRE.indexOf(e)} exterieur={exterieur} />)}
        <View style={{ width: CENTRE, height: CENTRE, borderRadius: CENTRE / 2, backgroundColor: couleurs.carte, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="location" size={26} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
        </View>
      </View>
      <Text style={[TYPO.note, { textAlign: "center" }]}>Aucun niveau ne commande aux autres.</Text>
      <View accessibilityRole="list" style={{ gap: PAS }}>
        {presents.map(n => {
          const on = actif === n.echelon;
          return (
            <Pressable key={n.echelon} testID="legende-niveau" onPress={() => choisir(n.echelon)} accessibilityRole="button"
              accessibilityState={{ selected: on }} aria-pressed={on} accessibilityLabel={`${n.niveau} : ${n.institution}. Montrer sa carte`}
              style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingHorizontal: PAS * 3,
                borderRadius: RAYON.bloc, borderWidth: 1, borderColor: on ? couleurs.encre : couleurs.trait, backgroundColor: couleurs.carte, ...enfonce(pressed) })}>
              <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: EPAISSEUR, borderColor: couleurs[n.echelon] }} />
              <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras, color: couleurs.encre }]}>{n.niveau}</Text>
              <Text style={[TYPO.note, { flex: 1 }]} numberOfLines={1}>{n.institution}</Text>
              <Ionicons name={on ? "close" : "chevron-forward"} size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
