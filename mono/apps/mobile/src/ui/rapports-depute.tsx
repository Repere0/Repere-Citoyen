/* LES RAPPORTS D'UN DÉPUTÉ, SUR SA FICHE (porteur, 26/12/2026 : « comme Sénat »). Ceux dont il est rapporteur, du plus récent au plus ancien, avec leur
 * nature, leur date de dépôt, leur commission et le document officiel. Dans un accordéon fermé : le fichier n'est demandé qu'à l'ouverture, le même pour
 * tout le monde (son adresse ne dit pas quel député est lu, invariant 2). Aucun total : ce serait un compteur d'élu (invariants 3 et 8). */
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { dateFr, de } from "@repere/core";
import { LienSortant } from "../lib/composants";
import { chargerRapportsDeputes } from "../lib/donnees";
import { CIBLE, PAS, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";
import { ReleveAncien } from "./releve-ancien";
import { TitreDepliable } from "./titre-depliable";

type Rapport = { uid: string; nature: string; date: string; titre: string; organe: string | null; rapporteurs: string[]; document: boolean; url: string };
type Fichier = { source: { producteur: string; licence: string; releve_le: string }; rapports: Rapport[] };
const MAX = 3; /* la même règle que ses questions écrites */

export function RapportsDepute({ refDepute, nom }: { refDepute: string; nom: string }) {
  const [f, setF] = useState<Fichier | null | undefined>(undefined);
  const [tous, setTous] = useState(false);
  useEffect(() => {
    let vivant = true;
    chargerRapportsDeputes().then(r => { const x = r.donnees as Fichier | null; if (vivant) setF(x && Array.isArray(x.rapports) ? x : null); }, () => { if (vivant) setF(null); });
    return () => { vivant = false; };
  }, []);
  if (f === undefined) return <Text style={TYPO.note} accessibilityLiveRegion="polite">Lecture des rapports…</Text>;
  if (!f) return <Text testID="rapports-depute-absents" style={TYPO.note}>Les rapports ne sont pas encore sur cet appareil. Ils restent consultables sur le site de l'Assemblée nationale.</Text>;
  const siens = f.rapports.filter(r => r.rapporteurs.includes(refDepute)), source = f.source;
  return (
    <View testID="rapports-depute" style={{ gap: PAS * 3 }}>
      <ReleveAncien quoi="Rapports de l'Assemblée" date={source.releve_le} />
      {siens.length ? (
        <Text style={TYPO.note}>Un rapporteur est désigné par sa commission pour étudier un texte ou un sujet, et en rendre compte aux autres députés.</Text>
      ) : (
        <Text style={TYPO.note}>Aucun rapport {de(nom)} dans les données de cette législature publiées par l'Assemblée nationale. Tous les députés ne sont pas désignés rapporteurs : cela ne dit rien du reste de leur travail.</Text>
      )}
      {siens.slice(0, tous ? undefined : MAX).map(r => (
        <View key={r.uid} testID="rapport-depute" style={{ gap: PAS }}>
          <Text style={TYPO.note}>{r.nature} · déposé le {dateFr(r.date)}{r.organe ? ` · ${r.organe}` : ""}</Text>
          <TitreDepliable texte={r.titre} style={TYPO.corps} />
          <LienSortant url={r.url} texte={r.document ? "Lire le document, sur le site de l'Assemblée" : "Le dossier de ce texte, sur le site de l'Assemblée"} />
        </View>
      ))}
      {siens.length > MAX ? (
        <Pressable onPress={() => setTous(x => !x)} accessibilityRole="button" accessibilityState={{ expanded: tous }} aria-expanded={tous}
          style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
          <Text style={TYPO.lien}>{tous ? "Voir moins de rapports" : "Voir ses rapports précédents"}</Text>
        </Pressable>
      ) : null}
      <Text style={TYPO.micro}>Source : {source.producteur}, dossiers législatifs ({source.licence}), relevé du {dateFr(source.releve_le)}. Titres écrits par l'Assemblée.</Text>
    </View>
  );
}
