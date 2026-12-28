/* LE QUIZ DU DICTIONNAIRE, SANS JEU (porteur, 26/12/2026, ADR 0043 ; un écran depuis le 13/11/2026).
 *
 * Une définition, quatre mots, un seul juste. Après la réponse : l'explication du dictionnaire et le texte officiel qui la fonde. À la fin de la
 * série : les notions à revoir, chacune avec son mot juste et sa définition.
 *
 * Retirés : les points, les rangs, la série de réponses justes, le résultat chiffré, le partage du résultat et leurs animations. Rien n'est gardé
 * sur l'appareil ; les notions à revoir vivent en mémoire, le temps de l'écran.
 * Vert et rouge du quiz (palette.ts, ADR 0009) : au quiz seul, jamais sans la coche et le mot écrits. */
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Animated, Easing, Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GLOSSAIRE } from "@repere/core";
import { mancheDuQuiz, type EntreeQuiz, type QuestionQuiz } from "../lib/quiz";
import { COULEURS_QUIZ } from "../lib/palette";
import { FILET, ACCENTS, CIBLE, ETAT, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { useBureau } from "../lib/bureau";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { mentionPdf } from "../lib/lien-sur.js";
import { enfonce, useMouvementReduit } from "./mouvement";
import { niveauTitre } from "./titre";

/* La définition est « en gros » : la taille descend d'un cran quand elle est longue, pour tenir sans défiler. */
const tailleEnonce = (n: number) => (n <= 80 ? 26 : n <= 130 ? 23 : n <= 170 ? 21 : 19);

/* Les quatre mots d'une question. Téléphone : une liste ; ordinateur : une grille 2 x 2, lettrée (porteur, 03/12/2026). */
export function ReponsesQuiz({ q, choix, repondre }: { q: QuestionQuiz; choix: number | null; repondre: (i: number) => void }) {
  const { bureau } = useBureau();
  const repondu = choix !== null;
  return (
    <View accessibilityRole="radiogroup" testID="quiz-reponses" style={bureau ? { flexDirection: "row", flexWrap: "wrap", gap: PAS * 3 } : { gap: PAS * 2 }}>
      {q.propositions.map((p, i) => {
        const estChoix = choix === i;
        const etat = !repondu ? "attente" : p.juste ? "juste" : estChoix ? "faux" : "autre";
        const plein = etat === "juste" || etat === "faux";
        const fond = etat === "juste" ? COULEURS_QUIZ.juste : etat === "faux" ? COULEURS_QUIZ.faux : couleurs.carte;
        const encre = plein ? COULEURS_QUIZ.texte : couleurs.encre;
        return (
          <Pressable key={p.cle} onPress={() => repondre(i)} disabled={repondu} accessibilityRole="radio" testID={`quiz-carte-${etat}`}
            accessibilityState={{ selected: estChoix, disabled: repondu }} aria-checked={estChoix}
            accessibilityLabel={`${p.texte}${etat === "juste" ? (estChoix ? ". Juste." : ". C'était le mot juste.") : etat === "faux" ? ". Faux." : ""}`}
            style={({ pressed }) => ({ minHeight: bureau ? 96 : CIBLE + 12, ...(bureau ? { width: "48.5%" } : null), flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingVertical: PAS * 2, paddingHorizontal: PAS * 4,
              borderRadius: RAYON.bloc, backgroundColor: fond, borderWidth: 1, borderColor: plein ? fond : couleurs.trait,
              opacity: etat === "autre" ? ETAT.attenue : pressed ? ETAT.enfonce : 1, transform: [{ scale: pressed && !repondu ? 0.985 : 1 }] })}>
            {bureau ? (
              <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: plein ? "transparent" : couleurs.voile }}>
                <Text style={{ fontFamily: POLICE.titre, fontSize: 16, color: encre }}>{"ABCD"[i]}</Text>
              </View>
            ) : null}
            <Text style={{ flex: 1, fontFamily: POLICE.titre, fontSize: bureau ? 20 : 16, lineHeight: bureau ? 28 : 22, color: encre }}>{p.texte}</Text>
            {plein ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: PAS }}>
                <Text style={{ fontFamily: POLICE.texteGras, fontSize: 14, color: encre }}>{etat === "juste" ? "Juste" : "Faux"}</Text>
                <Ionicons name={etat === "juste" ? "checkmark-circle" : "close-circle"} size={22} color={encre} accessible={false} importantForAccessibility="no" />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/* Après la réponse : ce que dit le dictionnaire, et le texte officiel. */
export function ExplicationQuiz({ q, choix, dico = false }: { q: QuestionQuiz; choix: number; dico?: boolean }) {
  return (
    <View style={{ gap: PAS * 2 }} testID="quiz-explication">
      <Text style={[TYPO.corps, { fontFamily: POLICE.titre }]} accessibilityLiveRegion="polite" testID="quiz-retour">
        {q.propositions[choix].juste ? `Juste : ${q.titre}.` : `Le mot juste : ${q.titre}.`}
      </Text>
      <Text style={TYPO.corps}>{q.explication}</Text>
      {q.reference ? (
        <Pressable onPress={() => ouvrirLien(q.reference!.url)} accessibilityRole="link" testID="quiz-reference" accessibilityLabel={`Texte de référence : ${q.reference.texte}${mentionPdf(q.reference.url)}. Ouvrir le site officiel`}
          style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
          <Text style={[TYPO.note, { color: couleurs.lien }]}>Texte de référence : {q.reference.texte}{mentionPdf(q.reference.url)}</Text>
        </Pressable>
      ) : null}
      {dico ? <Pressable onPress={() => router.push({ pathname: "/dictionnaire", params: { mot: q.cle } })} accessibilityRole="link" accessibilityLabel={`${q.titre} : ouvrir le dictionnaire`}
        style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
        <Text style={[TYPO.note, { color: couleurs.lien }]}>Ouvrir dans le dictionnaire</Text>
      </Pressable> : null}
    </View>
  );
}

/* Les notions à revoir, à la fin d'une série : le mot, sa définition entière, et sa fiche. */
export function NotionsARevoir({ notions }: { notions: QuestionQuiz[] }) {
  return (
    <View style={{ gap: PAS * 3 }} testID="quiz-a-revoir">
      {notions.length ? notions.map(q => (
        <View key={q.cle} testID="quiz-notion" style={{ gap: PAS, padding: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: FILET.n2 }}>
          <Text style={[TYPO.corps, { fontFamily: POLICE.titre }]} {...niveauTitre(3)}>{q.titre}</Text>
          <Text style={TYPO.corps}>{q.explication}</Text>
          <Pressable onPress={() => router.push({ pathname: "/dictionnaire", params: { mot: q.cle } })} accessibilityRole="link" accessibilityLabel={`${q.titre} : ouvrir le dictionnaire`}
            style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
            <Text style={[TYPO.note, { color: couleurs.lien }]}>Ouvrir dans le dictionnaire</Text>
          </Pressable>
        </View>
      )) : <Text style={TYPO.corps}>Aucune notion à revoir dans cette série.</Text>}
    </View>
  );
}

export function Quiz({ categorieDe, premier = null }: { categorieDe: (cle: string) => string; premier?: string | null }) {
  const entrees = useMemo<EntreeQuiz[]>(() => Object.entries(GLOSSAIRE as Record<string, { titre: string; corps: string }>)
    .map(([cle, m]) => ({ cle, titre: m.titre, corps: m.corps, categorie: categorieDe(cle) })), [categorieDe]);
  const [manche, setManche] = useState(0);
  /* Un tirage au hasard à chaque série. Le mot venu du dictionnaire n'est posé en premier qu'à la première. */
  const questions = useMemo<QuestionQuiz[]>(() => mancheDuQuiz(entrees, undefined, undefined, manche === 0 ? premier : null), [entrees, manche, premier]);
  const [rang, setRang] = useState(0);
  const [choix, setChoix] = useState<number | null>(null);
  const [aRevoir, setARevoir] = useState<QuestionQuiz[]>([]);
  const [fini, setFini] = useState(false);
  const reduit = useMouvementReduit();
  const marges = useSafeAreaInsets();
  const { bureau } = useBureau();
  const entree = useRef(new Animated.Value(1)).current;
  const defile = useRef<ComponentRef<typeof ScrollView>>(null);

  /* Transition entre deux questions : un fondu et une montée de 12 px, 220 ms. */
  useEffect(() => {
    if (reduit) { entree.setValue(1); return; }
    entree.setValue(0);
    Animated.timing(entree, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [rang, manche, fini, reduit, entree]);

  const total = questions.length;
  const q = questions[rang];
  const largeur = { maxWidth: bureau ? 760 : 560, width: "100%" as const, alignSelf: "center" as const };
  const cadre = { flexGrow: 1, paddingHorizontal: PAS * 6, paddingTop: PAS * 3, paddingBottom: PAS * 3, gap: PAS * 4, ...largeur,
    ...(bureau ? { flexGrow: 0, marginVertical: PAS * 8, padding: PAS * 10, borderRadius: RAYON.carte, backgroundColor: couleurs.carte } : null) };
  if (!q) return <View style={cadre}><Text style={TYPO.note}>Le quiz n'a pas de question à poser pour le moment.</Text></View>;

  const repondu = choix !== null;
  const derniere = rang + 1 >= total;
  const repondre = (i: number) => {
    if (repondu) return;
    setChoix(i);
    if (!q.propositions[i].juste) setARevoir(l => [...l, q]);
    /* L'explication s'ajoute sous les mots : on l'amène à l'écran. */
    setTimeout(() => defile.current?.scrollToEnd({ animated: !reduit }), 60);
  };
  const suivante = () => {
    setChoix(null);
    defile.current?.scrollTo({ y: 0, animated: false });
    if (derniere) setFini(true); else setRang(r => r + 1);
  };
  const autreSerie = () => { setFini(false); setRang(0); setChoix(null); setARevoir([]); setManche(m => m + 1); };

  const bouton = (texte: string, action: () => void, id: string) => (
    <Pressable onPress={action} accessibilityRole="button" accessibilityLabel={texte} testID={id}
      style={({ pressed }) => ({ minHeight: CIBLE + 8, borderRadius: RAYON.pastille, alignItems: "center", justifyContent: "center", backgroundColor: ACCENTS.autorite, ...enfonce(pressed) })}>
      <Text style={{ fontSize: 16, fontFamily: POLICE.section, color: ACCENTS.surAutorite }}>{texte}</Text>
    </Pressable>
  );
  /* Le bouton reste en bas de l'écran, hors du défilement : la question suivante est toujours à un geste. */
  const pied = (contenu: ReactNode) => (
    <View style={{ paddingHorizontal: PAS * 6, paddingTop: PAS * 2, paddingBottom: marges.bottom + PAS * 4, minHeight: CIBLE + 8 + PAS * 6, ...largeur }}>{contenu}</View>
  );

  if (fini) return (
    <View style={{ flex: 1 }}>
      <ScrollView {...MARQUE_DEFILEMENT} ref={defile} contentContainerStyle={cadre} alwaysBounceVertical={false}>
        <Text style={TYPO.question} {...niveauTitre(1)} testID="quiz-fin">{aRevoir.length ? "Revoir les notions mal comprises" : "Série terminée"}</Text>
        <NotionsARevoir notions={aRevoir} />
        <Text style={TYPO.note} testID="quiz-local">Rien n'est gardé ni envoyé : vos réponses s'effacent en quittant cet écran.</Text>
      </ScrollView>
      {pied(bouton("Cinq autres questions", autreSerie, "quiz-rejouer"))}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView {...MARQUE_DEFILEMENT} ref={defile} contentContainerStyle={cadre} alwaysBounceVertical={false}>
        <Text style={TYPO.note} testID="quiz-rang">Question {rang + 1} sur {total}</Text>
        <Animated.View key={`${manche}-${rang}`} style={{ gap: PAS * 4, opacity: entree, transform: [{ translateY: entree.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
          <View style={{ justifyContent: "center", gap: PAS * 2, minHeight: 120 }}>
            <Text style={TYPO.etiquette}>Quel mot correspond à cette définition ?</Text>
            <Text {...niveauTitre(1)} testID="quiz-enonce"
              style={{ fontFamily: POLICE.affiche, color: couleurs.encre, letterSpacing: -0.3, fontSize: tailleEnonce(q.enonce.length), lineHeight: Math.round(tailleEnonce(q.enonce.length) * 1.28) }}>{q.enonce}</Text>
          </View>
          <ReponsesQuiz q={q} choix={choix} repondre={repondre} />
          {repondu ? <ExplicationQuiz q={q} choix={choix} /> : null}
        </Animated.View>
      </ScrollView>
      {pied(repondu ? bouton(derniere ? "Terminer la série" : "Question suivante", suivante, "quiz-suivante") : null)}
    </View>
  );
}
