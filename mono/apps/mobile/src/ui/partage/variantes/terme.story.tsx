/* UN MOT DU DICTIONNAIRE (porteur, 26/12/2026) : le mot en grand, sa définition entière, le texte officiel. Rien d'autre : ni jugement, ni exemple politique.
 * Seuls les mots dont la référence a été relue ont une carte (references-mots.js). */
import type { ComponentRef, RefObject } from "react";
import { Text, View } from "react-native";
import { dateFr } from "@repere/core";
import { POLICE } from "../../../lib/theme";
import { NEUTRES_CARTE } from "../../../lib/palette";
import { CarteStory, Etiquette } from "../carte-story";

export function TermeStory({ refCarte, titre, corps, reference, releve }: { refCarte: RefObject<ComponentRef<typeof View> | null>; titre: string; corps: string; reference: string; releve: string }) {
  const P = NEUTRES_CARTE.noir, long = titre.length > 15, h = titre.length > 40 ? 22 : titre.length > 34 ? 26 : long ? 28 : 36;
  /* Place mesurée entre l'étiquette et la source : 258 pt. Le corps prend la plus grande taille qui tient (300 pt de large, 0,52 em par signe), de 12 à 20 pt. */
  const place = 258 - 14 - Math.round(h * 1.2) * (titre.length > 40 ? 3 : long ? 2 : 1);
  const t = Math.max(12, Math.min(20, Math.floor(Math.sqrt((place * 300) / (0.52 * 1.4 * corps.length)) * 0.9)));
  return (
    <CarteStory refCarte={refCarte} fond="noir" source={`Source : ${reference}, relu le ${dateFr(releve)}.`} invitation="Les mots de la vie publique"
      etiquette={<Etiquette fond="noir" texte="Dictionnaire citoyen" />}
      corps={<View style={{ gap: 14 }}>
        <Text testID="carte-terme" style={{ fontFamily: POLICE.affiche, color: P.encre, fontSize: h, lineHeight: Math.round(h * 1.2), letterSpacing: -0.6 }}>{titre}</Text>
        <Text testID="carte-definition" style={{ fontFamily: POLICE.texte, color: P.encre, fontSize: t, lineHeight: Math.round(t * 1.4) }}>{corps}</Text>
      </View>} />
  );
}
