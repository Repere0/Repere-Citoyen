/* VOLET (porteur, 27/12/2026 : « réduire le scrolling au max »). Un titre de section qui s'ouvre, avec au besoin une ligne qui dit déjà l'essentiel. Au
 * téléphone seulement : sur ordinateur, la section reste ouverte, telle qu'elle était (une carte si `carte`). Rien n'est retiré : le contenu est à un geste, et la page sans JavaScript l'écrit en entier. */
import { useState, type ReactNode } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { Carte } from "../lib/composants";
import { useBureau } from "../lib/bureau";
import type { Echelon } from "../lib/theme";
import { CIBLE, couleurs, DUREE, FILET, PAS, POLICE, TYPO } from "../lib/theme";
import { ChevronOuvrir, Details } from "./details";
import { Entree } from "./entree";
import { enfonce } from "./mouvement";
import { niveauTitre } from "./titre";

/* Les volets d'une page se suivent sans espace au téléphone ; sur ordinateur, chacun garde sa place dans la page. */
export function Volets({ children }: { children: ReactNode }) {
  return useBureau().bureau ? <>{children}</> : <View>{children}</View>;
}

export function Volet({ titre, sous, ouvert: depart = false, carte = false, echelon, children, testID }: {
  titre: string; sous?: string; ouvert?: boolean; carte?: boolean; echelon?: Echelon; children: ReactNode; testID?: string;
}) {
  const { bureau } = useBureau();
  const [ouvert, setOuvert] = useState(depart);
  if (bureau) return carte ? <Carte titre={titre} echelon={echelon}>{children}</Carte>
    : <View testID={testID} style={{ gap: PAS * 2 }}><Text style={TYPO.section} {...niveauTitre(2)}>{titre}</Text>{children}</View>;
  return (
    <View testID={testID} style={{ borderBottomWidth: 1, borderBottomColor: FILET.n1 }}>
      {/* Le titre de niveau 2 contient le bouton : les deux se trouvent au lecteur d'écran. */}
      <View {...(Platform.OS === "web" ? ({ role: "heading", "aria-level": 2 } as object) : {})}>
        <Pressable testID="volet" onPress={() => setOuvert(o => !o)} accessibilityRole="button" accessibilityLabel={sous ? `${titre}. ${sous}` : titre}
          accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert}
          style={({ pressed }) => [{ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingVertical: PAS * 2 }, enfonce(pressed)]}>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.titre }]}>{titre.replace(/ ([?!:;])/g, "\u00a0$1")}</Text>
            {sous ? <Text style={TYPO.note}>{sous}</Text> : null}
          </View>
          <ChevronOuvrir ouvert={ouvert} />
        </Pressable>
      </View>
      {ouvert ? <Entree montee={0} duree={DUREE.onglet}><View testID="volet-contenu" style={{ gap: PAS * 2, paddingBottom: PAS * 4 }}>{children}</View></Entree> : null}
    </View>
  );
}

/* Dans une carte : replié au téléphone, tel quel sur ordinateur. */
export function RepliTelephone({ titre, children }: { titre: string; children: ReactNode }) {
  return useBureau().bureau ? <>{children}</> : <Details titre={titre}><View style={{ gap: PAS * 4 }}>{children}</View></Details>;
}
