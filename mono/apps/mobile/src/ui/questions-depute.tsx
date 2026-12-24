/* LES QUESTIONS ÉCRITES D'UN DÉPUTÉ, SUR SA FICHE (porteur, 15/12/2026, phase 1.1 du V8).
 * Rendu dans un accordéon fermé (ui/details) : l'index des questions écrites (lourd) n'est demandé qu'à l'ouverture,
 * jamais à l'affichage de la fiche. L'adresse demandée est celle de l'index entier, la même pour tout le monde :
 * elle ne dit ni la commune ni le député consulté (invariant 2).
 * Le lien entre la question et le député passe par l'identifiant de l'Assemblée (PA…), jamais par le nom
 * (core/questions.js, questionsDuDepute). Chaque question renvoie à son texte officiel. */
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { ReleveAncien } from "./releve-ancien";
import { router } from "expo-router";
import { dateFr, de, questionsDuDepute } from "@repere/core";
import { chargerQuestionsEcritesIndex } from "../lib/donnees";
import { LienSortant } from "../lib/composants";
import { LienFleche } from "./liens-premium";
import { PAS, TYPO } from "../lib/theme";

type Question = { uid: string; n: string; d?: string; ministere?: string | null; analyse?: string | null; rep?: boolean; auteur?: { ref?: string | null } };
type Index = { questions: Question[]; source?: { releve_le?: string; licence?: string } };

const MAX = 3; /* porteur, 24/12/2026 : les trois dernières, la même règle pour chaque député */

export function QuestionsDepute({ refDepute, nom }: { refDepute: string; nom: string }) {
  const [index, setIndex] = useState<Index | null>(null);
  const [etat, setEtat] = useState<"chargement" | "pret" | "absent">("chargement");
  useEffect(() => {
    let vivant = true;
    chargerQuestionsEcritesIndex().then(r => {
      if (!vivant) return;
      const i = r.donnees as Index | null;
      setIndex(i); setEtat(i && Array.isArray(i.questions) ? "pret" : "absent");
    }, () => { if (vivant) setEtat("absent"); });
    return () => { vivant = false; };
  }, []);

  if (etat === "chargement") return <Text style={TYPO.note} accessibilityLiveRegion="polite">Lecture des questions écrites…</Text>;
  if (etat === "absent" || !index) {
    return <Text style={TYPO.note}>Les questions écrites ne sont pas encore sur cet appareil. Elles restent consultables sur le site de l'Assemblée nationale.</Text>;
  }
  /* Un index relevé avant le 15/12/2026 n'a pas l'identifiant de l'auteur : on ne sait pas qui a posé quoi.
     Dire « aucune question » serait faux (doctrine du vide). */
  if (!index.questions.some(q => q && q.auteur && "ref" in q.auteur)) {
    return (
      <Text testID="questions-depute-non-reliees" style={TYPO.note}>
        Le relevé présent sur cet appareil ne relie pas encore les questions écrites à leur auteur. Elles restent consultables sur le site de l'Assemblée nationale.
      </Text>
    );
  }
  const { total, questions } = questionsDuDepute(index, refDepute, MAX) as { total: number; questions: Question[] };
  const releve = index.source?.releve_le;
  if (!total) {
    return (
      <View style={{ gap: PAS }}>
      <Text testID="questions-depute-aucune" style={TYPO.note}>
        Aucune question écrite {de(nom)} dans les données publiées par l'Assemblée nationale{releve ? ` (relevé du ${dateFr(releve)})` : ""}.
      </Text>
      <ReleveAncien quoi="Questions écrites" date={releve} />
      </View>
    );
  }
  return (
    <View testID="questions-depute" style={{ gap: PAS * 3 }}>
      {/* Aucun total (porteur, 24/12/2026) : le nombre de questions d'un élu serait un compteur (invariants 3 et 8). */}
      <Text style={TYPO.corps}>{total > 1 ? "Ses questions les plus récentes :" : "Sa question la plus récente :"}</Text>
      <ReleveAncien quoi="Questions écrites" date={releve} />
      {questions.map(q => (
        <View key={q.uid} testID="question-depute" style={{ gap: PAS }}>
          <Text style={TYPO.note}>{q.d ? dateFr(q.d) : "Date non publiée"} · {q.ministere || "Ministère non précisé"} · {q.rep ? "réponse publiée" : "sans réponse publiée"}</Text>
          <Text style={TYPO.corps}>{q.analyse || `Question n° ${q.n}`}</Text>
          <LienSortant url={`https://www.assemblee-nationale.fr/dyn/17/questions/${q.uid}`} texte={`La question n° ${q.n}, sur le site de l'Assemblée`} />
        </View>
      ))}
      {total > MAX ? (
        /* La liste de l'Assemblée n'est pas filtrée par député : le lien dit ce qu'il ouvre, sans promettre ses seules questions. */
        <LienFleche texte="Toutes les questions écrites, avec la recherche par député" etiquette={`Toutes les questions écrites de l'Assemblée, avec la recherche par député (cherchez ${nom})`}
          onPress={() => router.push({ pathname: "/scrutins", params: { mode: "qe" } })} />
      ) : null}
      <Text style={TYPO.micro}>Source : Assemblée nationale, questions écrites{index.source?.licence ? ` (${index.source.licence})` : ""}{releve ? `, relevé du ${dateFr(releve)}` : ""}.</Text>
    </View>
  );
}
