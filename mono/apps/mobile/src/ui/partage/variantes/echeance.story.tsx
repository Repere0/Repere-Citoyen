/* UNE DATE DE LA PRÉSIDENTIELLE (porteur, 25/12/2026). La date en très grand, le fait, et ce qui reste à confirmer. Ni candidat, ni compte à rebours, ni
 * « allez voter » : une date publique, sa source. Dates : lib/elections.ts. */
import type { ComponentRef, RefObject } from "react";
import { Text, View } from "react-native";
import { dateFr } from "@repere/core";
import { ELECTIONS_VERIFIEES_LE } from "../../../lib/elections";
import { NEUTRES_CARTE } from "../../../lib/palette";
import { POLICE } from "../../../lib/theme";
import { CarteStory, Etiquette } from "../carte-story";

export function EcheanceStory({ refCarte, date, fait, note }: { refCarte: RefObject<ComponentRef<typeof View> | null>; date: string; fait: string; note?: string }) {
  const P = NEUTRES_CARTE.nuit, [jour, mois, annee] = dateFr(date).split(" ");
  const semaine = new Date(`${date}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", timeZone: "Europe/Paris" });
  return (
    <CarteStory refCarte={refCarte} fond="nuit" source={`Source : Service-public.gouv.fr, vérifié le ${dateFr(ELECTIONS_VERIFIEES_LE)}.`} invitation="S'inscrire et voter"
      etiquette={<Etiquette texte="Présidentielle" droite={annee} />}
      corps={<View style={{ gap: 14 }}>
        <View testID="carte-quand">
          <Text style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 18, lineHeight: 24 }}>{semaine}</Text>
          <Text numberOfLines={1} style={{ fontFamily: POLICE.affiche, color: P.encre, fontSize: 60, lineHeight: 68, letterSpacing: -2.5 }}>{`${jour} ${mois}`}</Text>
        </View>
        <View style={{ height: 1, backgroundColor: P.trait }} />
        <Text testID="carte-titre" style={{ fontFamily: POLICE.affiche, color: P.encre, fontSize: fait.length > 40 ? 22 : 25, lineHeight: fait.length > 40 ? 27 : 31, letterSpacing: -0.5 }}>{fait}</Text>
        <Text style={{ fontFamily: POLICE.texte, color: P.sourd, fontSize: 14, lineHeight: 20 }}>{`${note ? `${note} ` : ""}Date provisoire avant le décret (fin janvier).`}</Text>
      </View>} />
  );
}
