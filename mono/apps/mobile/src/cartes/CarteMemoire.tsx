/* RETENIR LA COMMUNE SUR CE TELEPHONE — 29/09/2026 (D-M3) ; 01/12/2026 (porteur, décision C1 du méga-bench UX).
 * Le lecteur le demande, ou rien n'est garde (invariant 2). Avant le 01/12, la question vivait en BAS de l'accueil,
 * au cinquième écran : le choix fait dans la recherche n'était pas retenu, et au retour le lecteur retombait sur
 * « Aucune commune n'est choisie ». Elle est désormais posée juste après le choix, sous la réponse héros, dans le premier écran, en deux réponses.
 * « Pas maintenant » ne garde rien et vaut pour la session. Ce que dit l'écran est ce que fait le code
 * (lib/memoire.ts) : deux codes publics dans le cache de l'application, jamais envoyés. « Oublier » est dans Réglages. */
import { useState } from "react";
import { Text, View } from "react-native";
import { Bouton, Texte } from "../lib/composants";
import { useSelection, type Choix } from "../lib/selection";
import { PAS, POLICE, RAYON, TYPO, couleurs } from "../lib/theme";

export function QuestionRetenir({ choix }: { choix: NonNullable<Choix> }) {
  const { retenue, retenir, ecartee, ecarter } = useSelection();
  const [refus, setRefus] = useState(false);
  const [vient, setVient] = useState(false);
  if (retenue && retenue.c === choix.insee) {
    return vient ? <Texte sourd>{choix.nom} est retenue sur cet appareil. Pour l'oublier : Réglages.</Texte> : null;
  }
  if (ecartee === choix.insee) return null;
  /* Compacte (01/12/2026) : posée sous la réponse héros, elle doit tenir dans le premier écran avec elle. */
  return (
    <View testID="question-retenir" accessibilityRole="summary"
      style={{ gap: PAS * 2, padding: PAS * 4, borderRadius: RAYON.carte, backgroundColor: couleurs.carte }}>
      <Text accessibilityRole="header" style={[TYPO.corps, { fontFamily: POLICE.titre, color: couleurs.encre }]}>{`Retenir ${choix.nom} sur cet appareil ?`}</Text>
      <Texte sourd>
        Rien n'est envoyé, aucun compte.{retenue ? " Elle remplace la commune retenue jusqu'ici." : ""}
      </Texte>
      {refus ? <Texte>Ce téléphone n'a pas permis de l'enregistrer. Vous pourrez la retaper à la prochaine ouverture.</Texte> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
        <Bouton texte="Oui, retenir" etiquette={`Oui, retenir ${choix.nom}`} onPress={() => { const ok = retenir(choix); setRefus(!ok); setVient(ok); }} />
        <Bouton texte="Pas maintenant" discret onPress={() => ecarter(choix.insee)} />
      </View>
    </View>
  );
}

