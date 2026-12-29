/* QUESTIONS ÉCRITES (porteur, 09/12/2026) : l'onglet du Parlement à côté des Questions au Gouvernement.
 * Une liste (député, ministère, date), une recherche (député, ministère ou mot-clé de l'analyse, règle
 * filtrerQuestions du cœur), et au toucher le détail : la question, puis la réponse du ministre, ou l'absence de
 * réponse dite en toutes lettres. Les textes sont ceux du Journal officiel, nettoyés de leur HTML, jamais réécrits.
 * Sans relevé publié : une phrase vraie et le lien de la source (invariant 5). Aucun ordre de valeur : les plus
 * récentes d'abord, comme le relevé. */
import { useEffect, useMemo, useState } from "react";
import { useBureau } from "../lib/bureau";
import { Pressable, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { dateFr, filtrerQuestions } from "@repere/core";
import { chargerQuestionEcriteLot, chargerQuestionsEcritesIndex } from "../lib/donnees";
import { Vide } from "../lib/composants";
import { couleurs, CIBLE, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { TRAIT_FORT } from "../lib/palette";
import { enfonce } from "./mouvement";
import { SquelettesListe } from "./squelette";
import { PastilleSource } from "./source";
import { ReleveAncien } from "./releve-ancien";
import { ReponseResumee, textePropre } from "./reponse-an";
import { LienFleche } from "./liens-premium";
import { ouvrirLien } from "../lib/ouvrir-lien";

type Resume = { uid: string; n: string; d: string; auteur: { nom: string | null }; ministere: string | null; rubrique: string | null; analyse: string | null; rep: boolean; lot: number };
type Detail = { uid: string; n: string; d: string; auteur: { nom: string | null }; groupe?: { nom: string }; question: string | null; reponse: string | null; reponsePublieeLe: string | null; url: string };
type Source = { producteur_affiche: string; licence: string; url: string; releve_le: string };
type Index = { total: number; tranches?: number; source: Source; questions: Resume[] };

const URL_SOURCE = "https://data.assemblee-nationale.fr/travaux-parlementaires/questions/questions-ecrites";
const MAX = 50;
/* 27/12/2026 (porteur, « réduire le scrolling ») : au téléphone, dix à la fois. */
const PAS_LISTE = 10;

export function QuestionsEcrites({ saisieInitiale = "" }: { saisieInitiale?: string } = {}) {
  const [index, setIndex] = useState<Index | null>(null);
  const [charge, setCharge] = useState(false);
  /* 15/12/2026 (audit V4, R2) : ouverte depuis la recherche générale, déjà filtrée par le mot cherché. */
  const [saisie, setSaisie] = useState(saisieInitiale);
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);

  useEffect(() => {
    let vivant = true;
    chargerQuestionsEcritesIndex({ complet: false }).then(r => { if (!vivant) return; setIndex((r.donnees as Index | null) || null); setCharge(true); });
    return () => { vivant = false; };
  }, []);

  /* 22/12/2026 (poids mesuré : 1,1 Mo compressé) : à l'arrivée, les plus récentes seulement ; l'index entier part à la
     première recherche. Tant qu'il n'est pas là, l'écran le dit et n'affirme aucune absence (invariant 5). */
  const partiel = !!index && !!index.tranches && index.questions.length < index.total;
  const cherche = saisie.trim().length > 0;
  const [panne, setPanne] = useState(false);
  const [essai, setEssai] = useState(0);
  useEffect(() => {
    if (!partiel || !cherche) return;
    let vivant = true;
    setPanne(false);
    chargerQuestionsEcritesIndex().then(r => { if (!vivant) return; if (r.donnees) setIndex(r.donnees as Index); else setPanne(true); }, () => { if (vivant) setPanne(true); });
    return () => { vivant = false; };
  }, [partiel, cherche, essai]);

  useEffect(() => {
    setDetail(null);
    const resume = index?.questions.find(q => q.uid === ouverte);
    if (!resume) return;
    let vivant = true;
    chargerQuestionEcriteLot(resume.lot).then(r => {
      if (!vivant) return;
      const lot = r.donnees as { questions: Detail[] } | null;
      setDetail(lot?.questions.find(q => q.uid === ouverte) || null);
    });
    return () => { vivant = false; };
  }, [index, ouverte]);

  const { bureau } = useBureau();
  const [max, setMax] = useState(PAS_LISTE);
  useEffect(() => { setMax(PAS_LISTE); }, [saisie]);
  const visibles = useMemo(() => (index ? filtrerQuestions(index.questions, saisie, MAX) as Resume[] : []), [index, saisie]);

  if (!index) {
    return charge ? (
      <Vide panne titre="Les questions écrites ne sont pas encore sur cet appareil."
        corps="Repère les republie chaque jour depuis l'Assemblée nationale ; elles restent consultables sur le site officiel."
        lien={{ texte: "Voir la source des questions écrites (Assemblée nationale)", url: URL_SOURCE }} />
    ) : <SquelettesListe n={3} hauteur={88} />;
  }

  return (
    <View style={{ gap: PAS * 3 }} testID="questions-ecrites">
      <View style={{ gap: PAS }}>
        <Text style={TYPO.etiquette}>À l'Assemblée</Text>
        <Text style={[TYPO.chiffre, { fontVariant: ["tabular-nums"] }]}>{index.total.toLocaleString("fr-FR")}</Text>
        <Text style={TYPO.corps}>questions écrites des députés dans le relevé officiel, avec la réponse du ministre quand elle est publiée.</Text>
        <ReleveAncien quoi="Questions écrites" date={index.source.releve_le} />
      </View>
      <TextInput autoComplete="off" inputMode="search" returnKeyType="search" testID="qe-recherche" value={saisie} onChangeText={setSaisie}
        placeholder="Député, ministère ou mot-clé" placeholderTextColor={couleurs.sourd}
        accessibilityLabel="Rechercher une question écrite par député, ministère ou mot-clé"
        style={[TYPO.corps, { minHeight: CIBLE, paddingHorizontal: PAS * 4, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: TRAIT_FORT, backgroundColor: couleurs.carte, color: couleurs.encre }]} />
      <Text style={TYPO.etiquette} accessibilityLiveRegion="polite">
        {saisie.trim() ? `${visibles.length}${visibles.length === MAX ? " premiers" : ""} résultat${visibles.length > 1 ? "s" : ""}${visibles.length === MAX ? " : précisez la recherche" : ""}` : "Questions récentes"}
      </Text>
      {partiel && cherche ? (panne ? (
        <LienFleche role="button" testID="qe-panne" texte="La liste complète n'est pas arrivée : seules les plus récentes sont cherchées. Réessayer" onPress={() => setEssai(n => n + 1)} />
      ) : <Text testID="qe-attente" style={TYPO.note} accessibilityLiveRegion="polite">{`Recherche dans les plus récentes ; la liste complète (${index.total.toLocaleString("fr-FR")}) se charge…`}</Text>) : null}
      {saisie.trim() && !visibles.length && !partiel ? (
        <Text testID="qe-aucun" style={TYPO.note}>Aucune question écrite ne correspond à « {saisie.trim()} » dans le relevé.</Text>
      ) : null}
      {(bureau ? visibles : visibles.slice(0, max)).map(x => {
        const on = ouverte === x.uid;
        const d = on && detail && detail.uid === x.uid ? detail : null;
        return (
          <View key={x.uid} testID="qe-item" style={{ borderRadius: RAYON.bloc, borderWidth: 1, borderColor: on ? couleurs.encre : couleurs.trait, backgroundColor: couleurs.sol, overflow: "hidden" }}>
            <Pressable onPress={() => setOuverte(on ? null : x.uid)} accessibilityRole="button" accessibilityState={{ expanded: on }} aria-expanded={on}
              /* 22/12/2026 : le sujet, coupé à deux lignes tant que la question est fermée, est lu en entier et s'écrit en entier à l'ouverture. */
              accessibilityLabel={`Question écrite de ${x.auteur.nom || "auteur non identifié"}, ${x.ministere || "ministère non précisé"}, ${x.d ? dateFr(x.d) : "date non fournie"}. ${[x.rubrique, x.analyse].filter(Boolean).join(" · ")} ${x.rep ? "Réponse publiée" : "Sans réponse"}, n° ${x.n}`}
              style={({ pressed }) => [{ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 3, padding: PAS * 4 }, pressed && enfonce(true)]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras }]} >{x.auteur.nom || "Auteur non identifié"}</Text>
                <Text style={TYPO.note}>{x.ministere || "Ministère non précisé"} · {x.d ? dateFr(x.d) : "Date non fournie"}</Text>
                {/* La rubrique est écrite : la recherche la lit, le lecteur doit voir pourquoi une question est sortie. */}
                {x.rubrique || x.analyse ? <Text style={TYPO.note}>{[x.rubrique, x.analyse].filter(Boolean).join(" · ")}</Text> : null}
                <Text style={TYPO.micro}>{x.rep ? "Réponse publiée" : "Sans réponse"} · n° {x.n}</Text>
              </View>
              <Ionicons name={on ? "chevron-up" : "chevron-down"} size={18} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
            </Pressable>
            {on ? (
              <View style={{ paddingHorizontal: PAS * 4, paddingBottom: PAS * 4, gap: PAS * 4 }}>
                {!d ? <SquelettesListe n={2} hauteur={64} /> : (
                  <>
                    <View testID="qe-question" style={{ gap: PAS * 2 }}>
                      <Text style={TYPO.etiquette}>La question</Text>
                      <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras }]}>{d.auteur.nom || "Auteur non identifié"}{d.groupe?.nom ? ` (${d.groupe.nom})` : ""}</Text>
                      {d.question ? <Text style={TYPO.corps}>{textePropre(d.question)}</Text>
                        : <Text style={TYPO.note}>Texte de la question non fourni dans les données ouvertes.</Text>}
                    </View>
                    <View testID="qe-reponse" style={{ gap: PAS * 2 }}>
                      <Text style={TYPO.etiquette}>Réponse du ministre{d.reponsePublieeLe ? `, publiée le ${dateFr(d.reponsePublieeLe.slice(0, 10))}` : ""}</Text>
                      {d.reponse ? <ReponseResumee plein texte={textePropre(d.reponse) || ""} />
                        : <Text style={TYPO.note}>Pas encore de réponse publiée au Journal officiel dans ce relevé.</Text>}
                    </View>
                    <LienFleche texte="Lire sur le site de l'Assemblée nationale" icone="open-outline" onPress={() => { ouvrirLien(d.url); }} />
                    <PastilleSource court source={{ producteur: index.source.producteur_affiche, licence: index.source.licence, url: d.url,
                      releve: index.source.releve_le, usage: "Repère reprend la question et la réponse publiées par l'Assemblée nationale, sans les réécrire." }} />
                  </>
                )}
              </View>
            ) : null}
          </View>
        );
      })}
      {!bureau && visibles.length > max ? <LienFleche role="button" testID="qe-suite" texte={`Voir ${Math.min(PAS_LISTE, visibles.length - max)} questions de plus`} onPress={() => setMax(m => m + PAS_LISTE)} /> : null}
    </View>
  );
}
