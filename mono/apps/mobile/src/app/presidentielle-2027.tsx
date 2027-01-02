/* PRÉSIDENTIELLE 2027 : LE HUB (porteur, 25/12/2026). Comprendre l'élection, voter, les institutions, vérifier. Il remplace la page du
 * 11/11/2026 qui montrait les candidatures déclarées avec parti, photo et site de campagne : le porteur interdit désormais tout cela.
 * La liste officielle aura sa page (app/candidats.tsx). Le texte est dans lib/hub-2027.json, lu aussi par la page sans JavaScript. */
import { Pressable, Text, View } from "react-native";
import { router, Stack } from "expo-router";
import { dateFr, jourParis } from "@repere/core";
import { aVenirAu, ECHEANCES_ELECTION } from "../lib/echeances";
import { useBureau } from "../lib/bureau";
import DATES from "../lib/elections-dates.json";
import HUB from "../lib/hub-2027.json";
import { joursAvant, STATUT_DATES } from "../lib/elections";
import type { SectionTexte } from "../lib/textes-publics";
import { CIBLE, couleurs, PAS, POLICE, RAYON, surface, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { BoutonPartageTexte } from "../ui/partage/partager-texte";
import { GroupeLiens, LienFleche } from "../ui/liens-premium";
import { Page, Question } from "../ui/page";
import { SectionsTexte } from "../ui/page-texte";
import { Regles2027 } from "../ui/regles-2027";
import { EtapeOuverte, ListeEtapes, useParcours } from "../ui/parcours-2027";
import { FonduOnglet } from "../ui/entree";
import { QuizDePage } from "../ui/quiz-de-page";
import { Volet } from "../ui/volet";
import { DeuxColonnes } from "../ui/sous-nav";

const dater = (s: SectionTexte): SectionTexte => JSON.parse(JSON.stringify(s).replace(/\{(\w+)\}/g, (_, c) => dateFr(DATES[c as keyof typeof DATES]))) as SectionTexte;
const PARTIES = HUB.parties.map(p => ({ cle: p.cle, titre: p.titre, sections: (p.sections as SectionTexte[]).map(dater) }));

export default function Presidentielle2027() {
  useTheme();
  const { bureau } = useBureau();
  const parcours = useParcours();
  const p = PARTIES.find(x => x.cle === parcours.cle) ?? PARTIES[0];
  /* 26/12/2026 (porteur) : la page s'ouvre sur ce qui vient, calculé chaque jour ; une date passée ne reste jamais « prochaine ». */
  const prochaine = aVenirAu(ECHEANCES_ELECTION, jourParis(new Date())).find(e => e.date);
  const dates = ([["Premier tour", DATES.tour1], ["Second tour", DATES.tour2]] as [string, string][]).filter(([, d]) => joursAvant(d) >= 0);
  const lesDates = dates.length ? (
          <View testID="hub-dates" style={{ gap: PAS * 3 }}>
            <View style={{ flexDirection: "row", gap: PAS * 3 }}>
              {dates.map(([l, d]) => (
                <View key={l} role="group" accessible accessibilityLabel={`${l} : ${dateFr(d)}`} style={{ flex: 1, gap: 2, padding: PAS * 4, borderRadius: RAYON.bloc, ...surface(1) }}>
                  <Text style={TYPO.note}>{l}</Text>
                  <Text style={[TYPO.corps, { fontFamily: POLICE.section, color: couleurs.encre }]}>{dateFr(d)}</Text>
                </View>
              ))}
            </View>
            <Text style={TYPO.note}>{STATUT_DATES}</Text>
          </View>
        ) : null;
  return (
    <Page colonnes={false}>
      <Stack.Screen options={{ title: "", headerRight: () => <BoutonPartageTexte titre="Présidentielle 2027" chemin="presidentielle-2027" /> }} />
      <View style={[{ width: "100%", gap: PAS * 6 }, bureau ? null : { maxWidth: 720 }]}>
        <Question etiquette={HUB.etiquette} question="Comprendre, voter, vérifier" sous={bureau || !parcours.ouverte ? HUB.intro[0] : undefined} />
        {prochaine ? <Text testID="prochaine-date" style={[TYPO.corps, { color: couleurs.encre }]}><Text style={{ fontFamily: POLICE.texteGras }}>{`Prochaine date : ${dateFr(prochaine.date as string)}.`}</Text>{` ${prochaine.fait}.${jourParis(new Date()).slice(0, 7) <= "2027-03" ? " Liste officielle des candidats : attendue en mars 2027." : ""}`}</Text> : null}
        {/* 28/12/2026 (porteur) : sur ordinateur, les dates, le quiz et les suites passent à droite ; au téléphone, l'ordre ne change pas. */}
        {/* Une étape ouverte au téléphone : la ligne « Prochaine date » suffit, et l'étape 6 porte toutes les dates. */}
        {bureau ? null : !parcours.ouverte ? lesDates : dates.length ? <Text style={TYPO.note}>{STATUT_DATES}</Text> : null}
        <DeuxColonnes gap={PAS * 6} principal={<>
        {/* 02/01/2027 (porteur, ADR 0050) : six étapes et un point de départ remplacent les quatre onglets. */}
        <EtapeOuverte parcours={parcours} etapes={PARTIES}>
        <View testID={`hub-${p.cle}`}>
        <FonduOnglet cle={p.cle} style={bureau ? { gap: PAS * 6 } : undefined}>
          <SectionsTexte volets sections={p.sections} />
          {p.cle === "election" ? (
            <Volet titre="Les règles du scrutin"><Regles2027 /></Volet>
          ) : null}
          <QuizDePage key={p.cle} page={`etape-${p.cle}` as "etape-election"} ou="cette étape" />
        </FonduOnglet>
        </View>
        </EtapeOuverte>
        </>} cote={<>
        <ListeEtapes parcours={parcours} etapes={PARTIES} />
        {bureau ? lesDates : null}
        <GroupeLiens>
          <LienFleche testID="vers-candidats" icone="people-outline" texte="Candidats déclarés, liste non officielle" onPress={() => router.push("/candidats")} />
          <LienFleche testID="vers-passees" icone="time-outline" texte="La participation depuis 1965" onPress={() => router.push("/presidentielles-passees")} />
          <LienFleche icone="calendar-outline" texte="Dates et démarches pour voter" onPress={() => router.push("/elections")} />
        </GroupeLiens>
        </>} />
      </View>
    </Page>
  );
}
