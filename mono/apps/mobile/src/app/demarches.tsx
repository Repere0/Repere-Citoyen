/* LES DÉMARCHES DE L'ÉTAT (22/12/2026, brief du porteur : élargir Outils au-delà de 32 services).
 * La liste officielle « Vos démarches essentielles » (DINUM), relevée par mono/scripts/collecte-demarches.mjs. Le fichier
 * n'est lu qu'à l'ouverture de cet écran. Ordre alphabétique ; la satisfaction et les volumes publiés par la DINUM ne
 * sont pas repris (invariant 3). Chaque ligne ouvre l'adresse officielle ; sans relevé, une phrase vraie et la source. */
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { dateFr, filtrerDemarches, statutDemarche } from "@repere/core";
import { chargerDemarches } from "../lib/donnees";
import { Vide } from "../lib/composants";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { FILET, couleurs, CIBLE, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { TRAIT_FORT } from "../lib/palette";
import { useTheme } from "../lib/themeChoix";
import { LienFleche } from "../ui/liens-premium";
import { enfonce } from "../ui/mouvement";
import { Page, Question } from "../ui/page";
import { PastilleSource } from "../ui/source";
import { SquelettesListe } from "../ui/squelette";
import { Onglets } from "../ui/stitch";

type Demarche = { id: string; nom: string; domaine: string; usagers: string[]; statut: string; fc: boolean; url: string };
type Releve = { genere_le: string; edition: string; source: { producteur: string; jeu: string; licence: string; url: string; maj: string }; demarches: Demarche[] };
type Pour = "tous" | "particulier" | "pro";
const URL_SOURCE = "https://www.data.gouv.fr/datasets/observatoire-de-la-qualite-des-demarches-en-ligne";
const PAS_LISTE = 15;

export default function Demarches() {
  useTheme();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [releve, setReleve] = useState<Releve | null>(null);
  const [charge, setCharge] = useState(false);
  const [saisie, setSaisie] = useState(typeof q === "string" ? q : "");
  const [pour, setPour] = useState<Pour>("tous");
  const [max, setMax] = useState(PAS_LISTE);
  useEffect(() => {
    let vivant = true;
    chargerDemarches().then(r => { if (vivant) { setReleve((r.donnees as Releve | null) || null); setCharge(true); } });
    return () => { vivant = false; };
  }, []);
  useEffect(() => { setMax(PAS_LISTE); }, [saisie, pour]);
  const liste = useMemo(() => filtrerDemarches(releve?.demarches, { saisie, pour }) as Demarche[], [releve, saisie, pour]);
  return (
    <Page sansDate>
      <Stack.Screen options={{ title: "Démarches de l'État" }} />
      <Question etiquette="Services publics" question="Démarches de l'État (DINUM)"
        sous="La liste publiée par la DINUM, avec les adresses officielles. Repère ne vous connecte à rien." />
      {!releve ? (charge ? (
        <Vide panne titre="La liste des démarches n'est pas encore sur cet appareil." corps="Repère la reprend de la Direction interministérielle du numérique ; elle reste consultable sur le site officiel."
          lien={{ texte: "Voir la liste sur data.gouv.fr", url: URL_SOURCE }} />
      ) : <SquelettesListe n={4} hauteur={72} />) : (
        <>
          {/* Porteur, 22/12/2026 : producteur, licence et date de mise à jour écrits en toutes lettres, avant la liste. */}
          <Text testID="demarches-provenance" style={TYPO.note}>{`Source : ${releve.source.producteur} · ${releve.source.licence} · mise à jour le ${dateFr(releve.source.maj)}.`}</Text>
          <TextInput autoComplete="off" inputMode="search" returnKeyType="search" testID="demarches-recherche" value={saisie} onChangeText={setSaisie} placeholder="Passeport, bourse, permis..." placeholderTextColor={couleurs.sourd}
            accessibilityLabel="Rechercher une démarche" autoCorrect={false}
            style={{ width: "100%", minHeight: CIBLE, borderWidth: 1, borderColor: TRAIT_FORT, borderRadius: RAYON.pastille, paddingHorizontal: PAS * 4, color: couleurs.encre, backgroundColor: couleurs.carte, fontSize: 16 }} />
          <Onglets testID="demarches-public" etiquette="Pour qui" actif={pour} choisir={setPour}
            valeurs={[{ cle: "tous" as Pour, texte: "Toutes" }, { cle: "particulier" as Pour, texte: "Particuliers" }, { cle: "pro" as Pour, texte: "Pros, assos" }]} />
          <Text testID="demarches-compte" style={TYPO.note} accessibilityLiveRegion="polite">{`${liste.length} démarche${liste.length > 1 ? "s" : ""}, par ordre alphabétique.`}</Text>
          {!liste.length ? <Text style={TYPO.corps}>{`Aucune démarche ne correspond${saisie.trim() ? ` à « ${saisie.trim()} »` : ""} dans cette liste, qui n'est pas complète. Essayez un autre mot, ou Service Public.`}</Text> : null}
          <View style={{ gap: PAS * 2 }}>
            {liste.slice(0, max).map(d => {
              const detail = [d.domaine, statutDemarche(d.statut), d.fc ? "FranceConnect" : null].filter(Boolean).join(" · ");
              return (
                <Pressable key={d.id} testID="demarche" onPress={() => ouvrirLien(d.url)} accessibilityRole="link" accessibilityLabel={`${d.nom}. ${detail}. Ouvre le site officiel`}
                  style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingVertical: PAS * 3, paddingHorizontal: PAS * 4,
                    borderRadius: RAYON.bloc, borderWidth: 1, borderColor: FILET.n2, backgroundColor: couleurs.carte, ...enfonce(pressed) })}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[TYPO.corps, { fontFamily: POLICE.texteMoyen }]}>{d.nom}</Text>
                    <Text style={TYPO.note}>{detail}</Text>
                  </View>
                  <Ionicons name="open-outline" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
                </Pressable>
              );
            })}
          </View>
          {liste.length > max ? <LienFleche role="button" testID="demarches-suite" texte={`Voir ${Math.min(PAS_LISTE, liste.length - max)} démarches de plus`} onPress={() => setMax(m => m + PAS_LISTE)} /> : null}
          {!liste.length ? <LienFleche texte="Chercher sur Service Public" onPress={() => ouvrirLien("https://www.service-public.gouv.fr")} /> : null}
          <Text style={TYPO.micro}>{`« ${releve.source.jeu} », édition ${releve.edition}. Le statut en ligne est celui que publie la DINUM ; les démarches sans adresse publiée n'y sont pas. Repère n'est affilié à aucun service.`}</Text>
          <PastilleSource source={{ producteur: releve.source.producteur, licence: releve.source.licence, url: releve.source.url, maj: releve.source.maj }} />
        </>
      )}
    </Page>
  );
}
