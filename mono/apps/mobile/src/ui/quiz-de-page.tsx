/* TROIS QUESTIONS EN BAS D'UNE PAGE (porteur, 26/12/2026) : les mots que la page emploie. Une ligne repliée ; rien ne se charge ni ne se tire au sort
 * avant qu'on l'ouvre. Chaque réponse renvoie au mot et à son texte officiel. Aucun résultat chiffré, rien de gardé (ADR 0043). */
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { GLOSSAIRE } from "@repere/core";
import { categorieDuMot } from "../lib/categories-mots";
import { MOTS_DE_PAGE, mancheDuQuiz, TAILLE_QUIZ_DE_PAGE, type QuestionQuiz } from "../lib/quiz";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";
import { ExplicationQuiz, NotionsARevoir, ReponsesQuiz } from "./quiz";
import { niveauTitre } from "./titre";

/* Un bloc qui reçoit le focus par programme, jamais par Tab. */
const FOCUS = (Platform.OS === "web" ? { tabIndex: -1 } : {}) as object;

function Questions({ page }: { page: keyof typeof MOTS_DE_PAGE }) {
  const questions = useMemo<QuestionQuiz[]>(() => mancheDuQuiz(Object.entries(GLOSSAIRE as Record<string, { titre: string; corps: string }>)
    .map(([cle, m]) => ({ cle, titre: m.titre, corps: m.corps, categorie: categorieDuMot(cle) })), TAILLE_QUIZ_DE_PAGE, undefined, null, MOTS_DE_PAGE[page]), [page]);
  const [rang, setRang] = useState(0);
  const [choix, setChoix] = useState<number | null>(null);
  const [aRevoir, setARevoir] = useState<QuestionQuiz[]>([]);
  const q = questions[rang];
  /* Le bouton « Question suivante » disparaît quand on le touche : le clavier et le lecteur d'écran repartent de la question, pas du haut de la page. */
  const bloc = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => { if (rang && Platform.OS === "web") (bloc.current as unknown as HTMLElement | null)?.focus?.(); }, [rang]);
  if (!q) return (
    <View ref={bloc} {...FOCUS} style={{ gap: PAS * 3 }} testID="quiz-de-page-fin">
      <Text style={[TYPO.corps, { fontFamily: POLICE.titre }]} {...niveauTitre(3)}>{aRevoir.length ? "Revoir les notions mal comprises" : "Terminé"}</Text>
      <NotionsARevoir notions={aRevoir} />
    </View>
  );
  return (
    <View ref={bloc} {...FOCUS} testID="quiz-de-page-question" style={{ gap: PAS * 3 }}>
      <Text style={TYPO.note}>Question {rang + 1} sur {questions.length}. Quel mot correspond à cette définition ?</Text>
      <Text style={TYPO.section} testID="quiz-de-page-enonce" {...niveauTitre(3)}>{q.enonce}</Text>
      <ReponsesQuiz q={q} choix={choix} repondre={i => { if (choix !== null) return; setChoix(i); if (!q.propositions[i].juste) setARevoir(l => [...l, q]); }} />
      {choix !== null ? (
        <>
          <ExplicationQuiz q={q} choix={choix} dico />
          <Pressable testID="quiz-de-page-suivante" onPress={() => { setChoix(null); setRang(r => r + 1); }} accessibilityRole="button"
            style={({ pressed }) => ({ minHeight: CIBLE, alignSelf: "flex-start", justifyContent: "center", paddingHorizontal: PAS * 6, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.encre, ...enfonce(pressed) })}>
            <Text style={TYPO.reponse}>{rang + 1 < questions.length ? "Question suivante" : "Terminer"}</Text>
          </Pressable>
        </>
      ) : null}
    </View>
  );
}

export function QuizDePage({ page }: { page: keyof typeof MOTS_DE_PAGE }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <View testID="quiz-de-page" style={{ gap: PAS * 2 }}>
      <Pressable onPress={() => setOuvert(o => !o)} accessibilityRole="button" accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert} accessibilityLabel="Trois questions sur les mots de cette page"
        style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
        <Ionicons name="school-outline" size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
        <Text style={[TYPO.reponse, { flex: 1 }]}>Trois questions sur cette page</Text>
        <Ionicons name={ouvert ? "chevron-up" : "chevron-down"} size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
      </Pressable>
      {ouvert ? <Questions page={page} /> : null}
    </View>
  );
}
