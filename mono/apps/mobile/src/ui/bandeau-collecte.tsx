/* LA DERNIÈRE COLLECTE RÉUSSIE (porteur, 25/12/2026) : Repère applique à sa propre fraîcheur la règle qu'il applique aux données.
 * Une ligne quand tout va bien ; un cadre visible au-delà de 24 h, en cas de désynchronisation, ou si la date ne peut pas être vérifiée. */
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { etatPublication } from "@repere/core";
import { chargerPublication } from "../lib/donnees";
import { TRAIT_FORT } from "../lib/palette";
import { couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";

export function BandeauCollecte() {
  const [e, setE] = useState<ReturnType<typeof etatPublication> | null>(null);
  useEffect(() => {
    let vivant = true;
    chargerPublication().then(p => { if (vivant) setE(etatPublication(p)); });
    return () => { vivant = false; };
  }, []);
  if (!e) return null;
  return (
    <View testID="derniere-collecte" style={[{ gap: PAS }, e.alerte && { borderWidth: 1, borderColor: TRAIT_FORT, borderRadius: RAYON.bloc, padding: PAS * 4 }]}>
      <Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.texteGras }]}>{e.titre}</Text>
      <Text style={TYPO.note}>{e.corps}</Text>
    </View>
  );
}
