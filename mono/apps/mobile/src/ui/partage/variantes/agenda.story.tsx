/* UN RENDEZ-VOUS DU PARLEMENT (refonte du 23/12/2026, porteur : « moche et pas clair, faire bien mieux »). Trois réponses, dans
   l'ordre où on se les pose : QUAND (la date, en très grand), QUOI (le sujet, puis le titre), ET MOI (ce qu'est la réunion et ce que
   couvre le sujet, tables fermées de @repere/core ; ou l'explication relue du dossier, avec sa mention).
   Pas de vote ni de résultat : un point de calendrier n'a pas encore de position. */
import type { ComponentRef, RefObject } from "react";
import { Text, View } from "react-native";
import { POLICE } from "../../../lib/theme";
import { NEUTRES_CARTE } from "../../../lib/palette";
import { CarteStory } from "../carte-story";

export type RendezVousPartage = {
  titre: string; institution: string; jourSemaine: string; numero: string; mois: string; heure?: string | null;
  theme?: string | null; couvre?: string | null; cestQuoi?: string | null;
  /* L'explication validée par le porteur, et sa mention obligatoire. */
  explication?: string | null; mention?: string | null; source: string;
};

export function AgendaStory({ refCarte, ...x }: { refCarte: RefObject<ComponentRef<typeof View> | null> } & RendezVousPartage) {
  const P = NEUTRES_CARTE.nuit;
  /* Le titre garde au plus cinq lignes entre la date et la phrase : 442 pt utiles, marque, source et bouton déduits. */
  const n = x.titre.length, t = n > 170 ? 15 : n > 120 ? 17 : n > 80 ? 20 : n > 45 ? 23 : 29;
  const moi = x.explication || x.cestQuoi;
  return (
    <CarteStory refCarte={refCarte} fond="nuit" source={[x.source, x.explication ? x.mention : null].filter(Boolean).join(" ")} invitation="Voir l'agenda du Parlement"
      corps={<View style={{ gap: 14 }}>
        <View testID="carte-quand" style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Text style={{ fontFamily: POLICE.affiche, color: P.encre, fontSize: 68, lineHeight: 68, letterSpacing: -3, fontVariant: ["tabular-nums"] }}>{x.numero}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: POLICE.affiche, color: P.encre, fontSize: 22, lineHeight: 26, letterSpacing: -0.4 }}>{x.mois}</Text>
            <Text numberOfLines={1} style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 14, lineHeight: 20 }}>{[x.jourSemaine, x.heure, x.institution].filter(Boolean).join(" · ")}</Text>
          </View>
        </View>
        <View style={{ height: 1, backgroundColor: P.trait }} />
        {x.theme ? (
          <View testID="carte-sujet" style={{ alignSelf: "flex-start", maxWidth: "100%", paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: P.trait, marginBottom: -4 }}>
            <Text numberOfLines={1} style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 12, lineHeight: 16 }}><Text style={{ fontFamily: POLICE.texteGras, color: P.encre }}>{x.theme}</Text>{x.couvre ? ` : ${x.couvre}` : ""}</Text>
          </View>
        ) : null}
        <Text testID="carte-titre" numberOfLines={7} style={{ fontFamily: POLICE.affiche, fontSize: t, lineHeight: Math.round(t * 1.2), letterSpacing: t > 20 ? -0.5 : -0.2, color: P.encre }}>{x.titre}</Text>
        {moi ? <Text testID="carte-moi" numberOfLines={4} style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 15, lineHeight: 21 }}>{moi}</Text> : null}
      </View>} />
  );
}
