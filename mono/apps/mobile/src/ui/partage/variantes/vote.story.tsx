/* CARTE VOTE (porteur, 03/12/2026, hotfix partage V1.2 ; remplace les deux cartes 4:5 de la page « Partager ce
   vote »). La ville dans l'étiquette du haut (elle flottait en bas à droite), le nom, la position en très grand, le
   sujet, la date ; la source en une ligne courte. La position s'écrit en toutes lettres, en encre : aucune couleur
   ne juge un vote (invariant 7). */
import type { ComponentRef, RefObject } from "react";
import { Text, View } from "react-native";
import { POLICE } from "../../../lib/theme";
import { NEUTRES_CARTE } from "../../../lib/palette";
import { CarteStory, Etiquette, tailleTitre } from "../carte-story";

export function VoteStory({ refCarte, commune, nom, verbe, sujet, date, scrutin }: {
  refCarte: RefObject<ComponentRef<typeof View> | null>; commune: string; nom: string; verbe: string; sujet: string; date: string; scrutin: string;
}) {
  const P = NEUTRES_CARTE.nuit;
  const t = tailleTitre(sujet, 26);
  return (
    <CarteStory refCarte={refCarte} fond="nuit" source={`Source : Assemblée nationale, scrutin n° ${scrutin}.`} invitation={"Et votre député\u00a0?"}
      etiquette={<Etiquette texte={commune} droite="Assemblée nationale" />}
      corps={<>
        <View style={{ gap: 4 }}>
          <Text numberOfLines={2} style={{ fontFamily: POLICE.section, color: P.encre, fontSize: 24, lineHeight: 30 }}>{nom}</Text>
          <Text style={{ fontFamily: POLICE.affiche, color: P.encre, fontSize: 50, lineHeight: 54, letterSpacing: -1.5 }}>{verbe}</Text>
        </View>
        <Text numberOfLines={6} style={{ fontFamily: POLICE.texteMoyen, color: P.encre, fontSize: t, lineHeight: Math.round(t * 1.25) }}>{sujet}</Text>
        <Text style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 15, lineHeight: 20 }}>Vote du {date}</Text>
      </>} />
  );
}
