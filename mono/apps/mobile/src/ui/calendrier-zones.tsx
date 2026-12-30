/* LE CALENDRIER EN TROIS ZONES (porteur, 29/12/2026).
 *  - Zone 1, « À retenir maintenant » : la prochaine échéance de l'élection (par exemple la date limite d'inscription) et la
 *    prochaine élection, la date seule (aucun compte à rebours). Remontées du pied de la frise.
 *  - Zone 2, « Ce qui vous concerne cette semaine » : les rendez-vous des 7 prochains jours dont le titre parle d'un thème
 *    choisi dans « Pour vous », Mes sujets (repere.profil, themes ; corrigé le 30/12 : ce n'est pas dans Réglages). Trois au plus, chacun ouvre sa fiche. Sinon une ligne vraie (invariant 5).
 *    Le rangement par thème est un calcul de Repère d'après les mots du titre : la phrase le dit.
 *  - Zone 3, « Les rendez-vous » : l'écran existant (semaine au Parlement, frise des jours). */
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { dateFr, jourFr, jourParis, themesDuTexte } from "@repere/core";
import { aVenirAu, ECHEANCES_ELECTION } from "../lib/echeances";
import { prochaineElection } from "../lib/elections";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { useProfil } from "../lib/profil";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";
import { niveauTitre } from "./titre";

export function TitreZone({ texte, testID }: { texte: string; testID: string }) {
  return <Text testID={testID} {...niveauTitre(2)} style={[TYPO.etiquette, { paddingTop: PAS * 2 }]}>{texte}</Text>;
}

function CarteDate({ testID, etiquette, fait, date, icone, onPress, nomLien }: {
  testID: string; etiquette: string; fait: string; date: string; icone: keyof typeof Ionicons.glyphMap; onPress: () => void; nomLien: string;
}) {
  return (
    <Pressable testID={testID} onPress={onPress} accessibilityRole="link" accessibilityLabel={`${etiquette} : ${dateFr(date)}, ${fait}. ${nomLien}`}
      style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 3, padding: PAS * 4, borderRadius: RAYON.carte,
        borderWidth: 1, borderColor: couleurs.trait, backgroundColor: couleurs.carte, ...enfonce(pressed) })}>
      <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: couleurs.encre, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name={icone} size={20} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={TYPO.etiquette}>{etiquette}</Text>
        <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras, color: couleurs.encre }]}>{dateFr(date)}</Text>
        <Text style={TYPO.note}>{fait}</Text>
      </View>
    </Pressable>
  );
}

/* Zone 1. Rien à retenir (après le second tour, par exemple) : la zone ne s'affiche pas, la phrase d'en-tête le dit déjà. */
export function ARetenir() {
  const jour = jourParis(new Date());
  const echeance = aVenirAu(ECHEANCES_ELECTION, jour).find(e => e.date && !/^Élection présidentielle/.test(e.fait));
  const pe = prochaineElection(new Date());
  const election = pe && pe.election.date ? pe.election : null;
  if (!echeance && !election) return null;
  return (
    <View testID="zone-a-retenir" style={{ gap: PAS * 2 }}>
      <TitreZone testID="titre-a-retenir" texte="À retenir maintenant" />
      {echeance ? <CarteDate testID="carte-echeance" etiquette="Prochaine échéance" fait={echeance.fait} date={echeance.date as string} icone="calendar-outline"
        onPress={() => ouvrirLien(echeance.source.url)} nomLien={`Source : ${echeance.source.nom}, ouvre un site externe`} /> : null}
      {election ? <CarteDate testID="jalon-election" etiquette="Prochaine élection" fait={election.titre} date={election.date as string} icone="checkbox-outline"
        onPress={() => router.push("/elections")} nomLien="Ouvrir : quand voter, et comment" /> : null}
    </View>
  );
}

type RendezVous = { jour: string; titre: string; institution: string };

/* Zone 2. `groupes` : les rendez-vous à venir, regroupés comme la frise ; `ouvrir` : la fiche d'un rendez-vous. */
export function ConcerneSemaine<G extends RendezVous>({ groupes, ouvrir }: { groupes: G[]; ouvrir: (g: G) => void }) {
  const { profil } = useProfil();
  const choisis = (profil?.themes || []) as string[];
  const jour = jourParis(new Date()), fin = jourParis(new Date(Date.now() + 7 * 864e5));
  const trouves = choisis.length
    ? groupes.filter(g => g.jour >= jour && g.jour < fin).map(g => ({ g, th: (themesDuTexte(g.titre) as string[]).filter(t => choisis.includes(t)) })).filter(x => x.th.length)
    : [];
  return (
    <View testID="zone-concerne" style={{ gap: PAS * 2 }}>
      <TitreZone testID="titre-concerne" texte="Ce qui vous concerne cette semaine" />
      {!choisis.length ? (
        <Pressable testID="concerne-aucun-theme" onPress={() => router.push("/pour-vous")} accessibilityRole="link"
          style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
          <Text style={TYPO.corps}>Vous n'avez choisi aucun sujet. <Text style={{ color: couleurs.lien, fontFamily: POLICE.texteMoyen }}>Choisir mes sujets dans « Pour vous »</Text></Text>
        </Pressable>
      ) : !trouves.length ? (
        <Text testID="concerne-rien" style={TYPO.corps}>{`Aucun rendez-vous des 7 prochains jours ne parle de vos sujets (${choisis.join(", ")}), d'après les mots des titres.`}</Text>
      ) : (
        <View style={{ gap: PAS * 2 }}>
          {trouves.slice(0, 3).map(({ g, th }) => (
            <Pressable key={`${g.jour}-${g.institution}-${g.titre}`} testID="concerne-item" onPress={() => ouvrir(g)} accessibilityRole="button"
              accessibilityLabel={`${jourFr(g.jour)}, ${g.institution} : ${g.titre}. Thème : ${th.join(", ")}. Ouvrir la fiche`}
              style={({ pressed }) => ({ minHeight: CIBLE, gap: 2, paddingVertical: PAS * 2, borderTopWidth: 1, borderTopColor: couleurs.trait, ...enfonce(pressed) })}>
              <Text style={TYPO.note}>{`${jourFr(g.jour)} · ${g.institution} · ${th.join(", ")}`}</Text>
              <Text style={[TYPO.corps, { color: couleurs.encre }]}>{g.titre}</Text>
            </Pressable>
          ))}
          <Text style={TYPO.micro}>Thèmes rangés par Repère d'après les mots du titre : l'Assemblée et le Sénat n'en publient pas.</Text>
        </View>
      )}
    </View>
  );
}
