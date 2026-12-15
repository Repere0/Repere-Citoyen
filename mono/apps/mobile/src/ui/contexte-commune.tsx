/* LA LIGNE DE CONTEXTE (porteur, 09/12/2026, lot 2 de la V2) : sous le nom de la commune, sa population et son taux de
 * chômage AU SENS DU RECENSEMENT (règle ligneContexte du cœur), avec leur source (invariant 4). Au bureau, la France
 * entière à côté, au même sens et la même année (ADR 0002). Une ligne au téléphone : l'accueil tient en 2 écrans. */
import { useEffect, useState } from "react";
import { Pressable, View, Text } from "react-native";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { enfonce } from "./mouvement";
import { ligneContexte } from "@repere/core";
import { chargerInseeIdf } from "../lib/donnees";
import { lireDecoupage, useDecoupage } from "../lib/decoupage";
import { CIBLE, PAS, TYPO } from "../lib/theme";
import { PastilleSource } from "./source";

type Insee = { maj: string; annee: string; source: { producteur: string; url: string; licence: string }; france: { taux: number }; communes: Record<string, number> };

export function ContexteCommune({ code, france = false, court = false, populationComptes = null }: { code: string; france?: boolean; court?: boolean; populationComptes?: number | null }) {
  const decoupage = useDecoupage(code);
  const [insee, setInsee] = useState<Insee | null>(null);
  const [publieLe, setPublieLe] = useState<string | null>(null);
  useEffect(() => {
    let vivant = true;
    chargerInseeIdf().then(r => { if (vivant) setInsee((r.donnees as Insee | null) || null); }, () => {});
    /* La date de la population : celle de la table des communes (paquet Etalab publié le 09/03/2026), lue dans le fichier. */
    lireDecoupage().then(d => { if (vivant) setPublieLe(d?.source?.publie_le ?? null); }, () => {});
    return () => { vivant = false; };
  }, []);
  const ligne = ligneContexte({ population: decoupage?.population ?? null, insee, code, france, court, populationComptes });
  if (!ligne) return null;
  /* 15/12/2026 (porteur, V8) : le taux de chômage vient d'un fichier sous ODbL. La mention est VISIBLE sous la ligne,
     avec un lien vers la licence, dès que le taux est affiché (jamais sans lui). */
  const chomageAffiche = !!insee && typeof insee.communes?.[code] === "number";
  return (
    <View>
    <View testID="contexte-commune" style={{ flexDirection: "row", flexWrap: court ? "nowrap" : "wrap", alignItems: "center", columnGap: PAS * 2,
      /* Sur le téléphone, la rangée fait 48 dp (la cible de la pastille) pour un texte de 20 : la cible déborde sur l'écart
         de la colonne au lieu de l'agrandir (l'accueil de Melun passait à 1 696 px, plafond 1 688). */
      ...(court ? { marginVertical: -PAS * 2 } : null) }}>
      {/* À 360 px, la ligne complète renvoyait la pastille seule sur une deuxième rangée (88 px) : sur le téléphone, le texte
          se replie à côté de la pastille, dans la hauteur de sa cible. */}
      <Text style={[TYPO.note, court ? { flexShrink: 1 } : null]}>{ligne}</Text>
      <PastilleSource court nom="Insee" source={{
        producteur: insee ? `${insee.source.producteur} ; population : Insee, découpage administratif Etalab` : "Insee, découpage administratif Etalab (population municipale)",
        licence: insee ? insee.source.licence : "Licence Ouverte", url: insee ? insee.source.url : "https://github.com/etalab/decoupage-administratif",
        releve: insee ? insee.maj : undefined, maj: publieLe ?? undefined,
        usage: "Le taux de chômage au sens du recensement n'est pas le taux officiel du Bureau international du travail (enquête Emploi) : il est en général plus élevé.",
      }} />
    </View>
    {chomageAffiche ? (
      /* Cible de 48 dp, mais rangée de 20 : la cible déborde sur les marges au lieu d'agrandir l'accueil. */
      <Pressable testID="mention-odbl" onPress={() => ouvrirLien(LICENCE_ODBL)} accessibilityRole="link"
        accessibilityLabel="Source : Insee, données sous licence ODbL. Lire la licence, site externe"
        style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", marginVertical: -(CIBLE - 20) / 2, ...enfonce(pressed) })}>
        {/* Le mot « ODbL » porte le style des liens (TYPO.lien, seul à souligner), à la taille de la mention. */}
        <Text style={TYPO.micro}>Source : Insee, données sous licence <Text style={[TYPO.lien, { fontSize: TYPO.micro.fontSize, lineHeight: TYPO.micro.lineHeight }]}>ODbL ↗</Text></Text>
      </Pressable>
    ) : null}
    </View>
  );
}

const LICENCE_ODBL = "https://opendatacommons.org/licenses/odbl/1-0/";
