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
import { useRef, type ComponentRef } from "react";
import { Animated, Platform, Pressable, ScrollView, Text, View, type GestureResponderEvent } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { CIBLE, couleurs, OMBRE, PAS, POLICE, RAYON, TEINTES, TYPO, type Echelon } from "../lib/theme";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { enfonce, useApparition } from "./mouvement";

const ORDRE: Echelon[] = ["ville", "agglo", "dept", "region", "france"];
/* 09/12/2026 (porteur, hotfix premium : « couleurs fades ») : trait de 3 à 5 px, et chaque anneau est un disque plein
   de la teinte de son échelon, posé sur le suivant avec une ombre douce : les bandes se lisent comme des marches. */
const EPAISSEUR = 5;
const OMBRE_ANNEAU = () => ({ shadowColor: OMBRE.shadowColor, shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 });
/* 24 (20 avant le 08/12/2026) : les noms des anneaux (16 px de haut) gardent 8 px d'écart au moins. */
const PAS_ANNEAU = 24;
const CENTRE = 56;

/* 02/12/2026 (V2) : chaque anneau porte son nom, posé sur son trait en haut du dessin, sur le fond de la page : on lit
   le niveau sans aller chercher la légende. Les noms s'échelonnent du centre vers l'extérieur, comme les anneaux. */
const NOMS: Record<Echelon, string> = { ville: "Commune", agglo: "Interco", dept: "Département", region: "Région", france: "Parlement" };

function Anneau({ e, rang, exterieur, k = 1 }: { e: Echelon; rang: number; exterieur: number; k?: number }) {
  const apparition = useApparition(rang * 60);
  const diametre = (CENTRE + (rang + 1) * PAS_ANNEAU * 2) * k;
  return (
    <>
      <Animated.View testID="anneau" style={{ position: "absolute", width: diametre, height: diametre, borderRadius: diametre / 2,
        borderWidth: EPAISSEUR, borderColor: couleurs[e], backgroundColor: TEINTES[e], ...OMBRE_ANNEAU(), opacity: apparition,
        transform: [{ scale: apparition.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }} />
      <Animated.Text testID="nom-anneau" style={{ position: "absolute", top: (exterieur - diametre) / 2 - 8, paddingHorizontal: 4,
        backgroundColor: couleurs.sol, color: couleurs.encre, fontSize: 12, lineHeight: 16, fontFamily: POLICE.texteGras, opacity: apparition }}>
        {NOMS[e]}
      </Animated.Text>
    </>
  );
}

/* L'anneau sous le doigt (02/12/2026, porteur : « quand je clique sur un cercle, rien ne se passe »). Le rayon du
   toucher, mesuré depuis le centre du dessin, désigne l'anneau dont la bande le contient ; au centre, la commune ;
   hors du dernier anneau, rien. Fonction pure : la géométrie est celle des anneaux dessinés ci-dessus. */
export function anneauSous(rayon: number, k = 1): Echelon | null {
  if (rayon <= (CENTRE * k) / 2) return "ville";
  const rang = Math.ceil((rayon - (CENTRE * k) / 2) / (PAS_ANNEAU * k)) - 1;
  return rang >= 0 && rang < ORDRE.length ? ORDRE[rang] : null;
}

export function CerclesPouvoirs({ niveaux, actif, choisir, sansLegende = false, echelle: k = 1 }: {
  niveaux: { echelon: Echelon; niveau: string; institution: string }[];
  actif: Echelon | null; choisir: (e: Echelon) => void;
  /* Le dessin seul (miniature du cockpit, 03/12/2026) : la carte qui le porte a son propre lien, lisible au clavier. */
  sansLegende?: boolean;
  /* Refonte desktop (03/12/2026) : les cercles en grand sur ordinateur (1,6 fois). */
  echelle?: number;
}) {
  const exterieur = (CENTRE + ORDRE.length * PAS_ANNEAU * 2) * k;
  const presents = ORDRE.map(e => niveaux.find(n => n.echelon === e)).filter((n): n is NonNullable<typeof n> => !!n);
  const dessin = useRef<ComponentRef<typeof View>>(null);
  /* Le dessin se touche aussi, au doigt ou à la souris ; il reste caché au lecteur d'écran, qui a la légende (les
     mêmes choix, nommés). Sur le web, la position vient du rectangle du dessin ; ailleurs, de locationX/Y. */
  const toucher = (ev: GestureResponderEvent) => {
    const ne = ev.nativeEvent as unknown as { clientX?: number; clientY?: number; locationX: number; locationY: number };
    let x = ne.locationX, y = ne.locationY;
    const n = dessin.current as unknown as { getBoundingClientRect?: () => { left: number; top: number } } | null;
    if (Platform.OS === "web" && n && n.getBoundingClientRect && ne.clientX != null && ne.clientY != null) {
      const r = n.getBoundingClientRect(); x = ne.clientX - r.left; y = ne.clientY - r.top;
    }
    const largeur = (n as unknown as { offsetWidth?: number } | null)?.offsetWidth ?? exterieur;
    const e = anneauSous(Math.hypot(x - largeur / 2, y - exterieur / 2), k);
    if (e && presents.some(p => p.echelon === e)) choisir(e);
  };
  return (
    <View testID="cercles-pouvoirs" style={{ gap: PAS * 2 }}>
      <Pressable ref={dessin} testID="dessin-anneaux" onPress={toucher} accessible={false} focusable={false} importantForAccessibility="no-hide-descendants"
        style={({ pressed }) => ({ height: exterieur, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
        {[...ORDRE].reverse().map(e => <Anneau key={e} e={e} rang={ORDRE.indexOf(e)} exterieur={exterieur} k={k} />)}
        <View style={{ width: CENTRE * k, height: CENTRE * k, borderRadius: (CENTRE * k) / 2, backgroundColor: couleurs.carte, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="location" size={26} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
        </View>
      </Pressable>
      {sansLegende ? null : <>
      <Text style={[TYPO.note, { textAlign: "center" }]}>Aucun niveau ne commande aux autres. Touchez un cercle.</Text>
      {/* 02/12/2026 (porteur) : une rangée de puces au lieu d'une pile de cinq lignes (~260 px mesurés) ; l'institution
          reste dans le nom lu par le lecteur d'écran et sur la carte du niveau. */}
      {/* 22/12/2026 (audit) : un groupe de boutons, pas une liste (une liste n'admet que des éléments de liste ; axe, critique). */}
      {/* 09/12/2026 (porteur, « moins de scroll ») : une seule ligne de puces, qu'on fait glisser ; le contenu remonte. */}
      <ScrollView {...MARQUE_DEFILEMENT} horizontal testID="legende-niveaux" role="group" aria-label="Les niveaux de décision" showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, marginHorizontal: -PAS * 4 }} contentContainerStyle={{ gap: PAS * 2, paddingHorizontal: PAS * 4 }}>
        {presents.map(n => {
          const on = actif === n.echelon;
          return (
            <Pressable key={n.echelon} testID="legende-niveau" onPress={() => choisir(n.echelon)} accessibilityRole="button"
              accessibilityState={{ selected: on }} aria-pressed={on} accessibilityLabel={`${[...new Set([NOMS[n.echelon], n.niveau, n.institution])].join(", ")}. Montrer sa carte`}
              style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, paddingHorizontal: PAS * 2,
                borderRadius: RAYON.pastille, borderWidth: on ? 2 : 1, borderColor: on ? couleurs.encre : couleurs.trait, backgroundColor: couleurs.carte, ...enfonce(pressed) })}>
              <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: EPAISSEUR, borderColor: couleurs[n.echelon] }} />
              <Text style={[TYPO.note, { fontFamily: POLICE.texteGras, color: couleurs.encre }]}>{NOMS[n.echelon]}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      </>}
    </View>
  );
}
