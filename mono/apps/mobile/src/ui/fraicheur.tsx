/* INVARIANT 9 — FRAICHEUR (decision du porteur, 30/09/2026), sur le telephone.
 *
 * Meme etat et memes phrases que le site (packages/data-utils/src/client.js,
 * PHRASES_FRAICHEUR) : une donnee gardee sur l'appareil peut etre affichee,
 * jamais presentee comme actuelle si elle ne l'est pas. Place dans `Page` :
 * tous les ecrans de detail le portent, pas seulement l'accueil.
 *
 * AU RETOUR AU PREMIER PLAN, l'application redemande l'index : une application
 * laissee ouverte plusieurs jours ne le faisait jamais (faille F-2 du 30/09).
 * Si une publication est parue, l'ecran le dit et propose la mise a jour ;
 * il ne recharge jamais de lui-meme ce que le lecteur est en train de lire. */
import { useEffect, useState } from "react";
import { AppState, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ageReleve, dateFr } from "@repere/core";
import {
  etatFraicheur, surFraicheur, verifierPublication, publicationPriseEnCompte, phraseFraicheur, FRAICHEUR,
} from "../lib/donnees";
import { useCommuneChoisie } from "../lib/useCommune";
import { feuille, CIBLE, couleurs, PAS, RAYON, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";
import { ouvrirLien } from "../lib/ouvrir-lien";

export function BandeauFraicheur() {
  const [e, setE] = useState(etatFraicheur());
  const { reessayer } = useCommuneChoisie();
  useEffect(() => {
    const desabonner = surFraicheur(setE);
    const abo = AppState.addEventListener("change", s => { if (s === "active") verifierPublication().catch(() => {}); });
    return () => { desabonner(); abo.remove(); };
  }, []);
  if (e.etat !== FRAICHEUR.PRECEDENTE && e.etat !== FRAICHEUR.INCONNUE) return null;
  /* La phrase porte la date de la publication affichee (phraseFraicheur, partagee avec le site). */
  const p = phraseFraicheur(e);
  if (!p) return null;
  return (
    <View style={s.bandeau} testID="fraicheur" accessibilityRole="summary">
      <Text style={[TYPO.note, { color: couleurs.encre, fontWeight: "600" }]}>{p.titre}</Text>
      <Text style={TYPO.note}>{p.corps}</Text>
      {p.action ? (
        <Pressable accessibilityRole="button" onPress={() => { publicationPriseEnCompte(); reessayer(); }}
          style={({ pressed }) => [s.bouton, pressed && enfonce(true)]}>
          <Text style={s.boutonTexte}>{p.action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/* La date de publication des donnees, en tete de chaque ecran (chantier 6, 30/10/2026).
   C'est la date de construction de l'index (generation), pas celle d'un releve par
   source : l'ecran ne la presente pas comme une date de source. Rien s'il n'y en a pas. */
/* « flottant » : la ligne se pose dans la marge haute de Page (16 px), sans repousser
   le contenu. Les réponses d'abord doivent tenir dans le premier écran à 390 x 844 :
   une ligne en flux les faisait passer de 839 à 877 px (parcours navigateur). */
export function DatePublication({ flottant = false, compact = false, badge = false, marge = PAS * 4 }: { flottant?: boolean; compact?: boolean; badge?: boolean; marge?: number }) {
  const [e, setE] = useState(etatFraicheur());
  useEffect(() => {
    const desabonner = surFraicheur(setE);
    return () => { desabonner(); };
  }, []);
  const jour = e.generation ? String(e.generation).slice(0, 10) : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(jour)) return null;
  const style = flottant
    ? { position: "absolute" as const, top: 0, left: marge, right: marge, fontSize: 12, lineHeight: 16, color: couleurs.sourd }
    : compact ? TYPO.micro : [TYPO.micro, { marginBottom: PAS * 2 }];
  /* Polish (25/11/2026) : à côté du logo de l'accueil, la phrase courte tient sur deux lignes. */
  /* 01/12/2026 (méga-bench UX v2, UX-37) : une seule formule pour la même date, celle de l'accueil d'une commune
     (« Publication Repère du … »). Avant : « Données du … », « Données Repère publiées le … » et « Publication Repère du … ». */
  /* 26/12/2026 (porteur) : « Mise à jour le 26 décembre 2026 » remplace « Éd. 26 déc. 2026 » (et lève le refus du 28/11). C'est la date de
     la publication de Repère, pas celle de chaque source : le lecteur d'écran l'entend, et chaque donnée garde la sienne (invariant 9). */
  if (badge) {
    return <Text role="group" testID="date-publication" accessibilityLabel={`Mise à jour de Repère le ${dateFr(jour)}`}
      style={[TYPO.micro, { fontSize: 12, lineHeight: 14, color: couleurs.sourd }]}>{`Mise à jour le ${dateFr(jour)}`}</Text>;
  }
  return <Text testID="date-publication" style={style}>{compact ? `Publication Repère du ${dateFr(jour)}` : `Publication Repère du ${dateFr(jour)}.`}</Text>;
}

/* LA DATE D'UNE DONNEE ET SON ANCIENNETE, D'UN COUP D'OEIL (V13, bloc A, 30/10/2026).
   « Comptes OFGL du 29 juillet 2026 · il y a 93 jours · Source ». Jamais « à jour »
   (invariant 9) : la date brute et le nombre de jours, comptes a l'heure de Paris
   (ageReleve, @repere/core). Décision du porteur, 10/11/2026 : la ligne reste en gris neutre et en
   graisse normale quel que soit l'âge ; le nombre de jours est le seul signal.
   Toute la ligne est le lien vers la source (44 px, cible tactile du projet). */
export const ilYa = (n: number) => (n <= 0 ? "aujourd'hui" : `il y a ${n} jour${n > 1 ? "s" : ""}`);
/* « avant » : une ligne de contexte posee dans le meme lien (Aujourd'hui : departement et region),
   pour ne pas ajouter de hauteur au premier ecran (les trois reponses doivent y tenir). */
export function DateDonnee({ quoi, date, url, testID, avant }: { quoi: string; date?: string | null; url?: string | null; testID?: string; avant?: string }) {
  const jour = date ? String(date).slice(0, 10) : "";
  const age = ageReleve(jour);
  if (age === null || age < 0) return null;
  const ouvrir = () => (url ? ouvrirLien(url) : router.push("/sources"));
  /* Refonte (porteur, 09/11/2026) : la source en tête d'écran est une icône d'information discrète ;
     le nom accessible dit toujours « Ouvrir la source ». */
  const lienSource = <Ionicons name="information-circle-outline" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />;
  return (
    <Pressable testID={testID} onPress={ouvrir} accessibilityRole="link"
      accessibilityLabel={`${quoi} du ${dateFr(jour)}${age > 0 ? `, ${ilYa(age)}` : ""}. ${url ? "Ouvrir la source, site externe" : "Voir les sources"}`}
      /* 45 px : la regle du projet (44) plus un pixel, car le navigateur a mesure 43,99999 px
         (arrondi sous-pixel) ; et non CIBLE (48) : trois pixels qui
         gardent la troisieme reponse d'Aujourd'hui dans le premier ecran a 390 x 844. */
      style={({ pressed }) => ({ minHeight: 48 /* 48 dp, recommandation Android (bench du 08/12/2026) */, justifyContent: "center", ...enfonce(pressed) })}>
      {/* Avec « avant », « Source » monte sur la premiere ligne : la date tient alors sur une
         seule ligne a 390 px, et le lien garde 44 px (mesure du parcours navigateur). */}
      {avant ? (
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: PAS * 2 }}>
          <Text style={{ fontSize: 14, lineHeight: 19, color: couleurs.sourd, flexShrink: 1 }}>{avant}</Text>
          {lienSource}
        </View>
      ) : null}
      {/* Step Up (25/11/2026) : en 14 px la date passe sur deux lignes ; l'icône reste à côté (plus sur une troisième
         ligne), pour garder la réponse héros d'Aujourd'hui dans le premier écran (parcours-web, 390 x 844). */}
      <View style={{ flexDirection: "row", alignItems: "center", columnGap: PAS * 2 }}>
        <Text style={{ fontSize: 14, lineHeight: 19, color: couleurs.sourd, flexShrink: 1 }}>
          {/* Insécables autour du point (26/11/2026). 29/12/2026 (porteur) : « Relevé du 29 décembre · aujourd'hui » disait deux
              fois la même chose ; le jour même, la date suffit. L'âge s'écrit dès le lendemain (invariant 9). */}
          {quoi} du {dateFr(jour)}{age > 0 ? `\u00a0·\u00a0${ilYa(age)}` : ""}
        </Text>
        {avant ? null : lienSource}
      </View>
    </Pressable>
  );
}

const s = feuille(() => StyleSheet.create({
  bandeau: { borderLeftWidth: 3, borderLeftColor: couleurs.encre, backgroundColor: couleurs.voile,
    borderTopRightRadius: RAYON.bloc, borderBottomRightRadius: RAYON.bloc, paddingHorizontal: PAS * 3, paddingVertical: PAS * 2, gap: PAS },
  bouton: { minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start" },
  boutonTexte: { fontSize: 16, fontWeight: "500", color: couleurs.lien },
}));
