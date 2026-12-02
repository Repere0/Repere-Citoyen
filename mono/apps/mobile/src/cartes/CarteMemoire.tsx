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
import { useBienvenue } from "../lib/bienvenue";
import { useProfil } from "../lib/profil";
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

/* LA CARTE DU PRÉNOM (02/12/2026, porteur, onboarding V1.1, ADR 0017).
 * Le prénom se propose APRÈS la première valeur : jamais à la première ouverture, seulement quand le lecteur revient
 * (une commune retenue dès l'ouverture, qui ouvre sur l'accueil et sa carte « Votre commune »), sans prénom ni réponse,
 * et une fois la question des alertes réglée — une seule proposition à la fois. « Choisir un prénom » ouvre l'écran existant ; « Non merci » est définitif
 * (prenomRepondu). Le prénom reste sur l'appareil, jamais transmis (invariant 2). */
export function CartePrenom() {
  const { retenue, revient } = useSelection();
  const { profil, absent, modifier } = useProfil();
  const { ouvrir } = useBienvenue();
  if (!revient || !absent || !profil || profil.alertes === null || !retenue) return null;
  return (
    <View testID="carte-prenom" accessibilityRole="summary"
      style={{ gap: PAS * 2, padding: PAS * 4, borderRadius: RAYON.carte, backgroundColor: couleurs.carte }}>
      <Text accessibilityRole="header" style={[TYPO.corps, { fontFamily: POLICE.titre, color: couleurs.encre }]}>Comment doit-on vous appeler ?</Text>
      <Texte sourd>Pour vous dire bonjour. Facultatif : votre prénom reste sur cet appareil et n'est jamais envoyé.</Texte>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
        <Bouton texte="Choisir un prénom" onPress={ouvrir} />
        <Bouton texte="Non merci" etiquette="Non merci, pas de prénom" discret onPress={() => modifier({ prenomRepondu: true })} />
      </View>
    </View>
  );
}
