/* UN TEXTE PUBLIC DE REPÈRE (25/12/2026) : correction, journal, gouvernance… Des phrases courtes, un titre par idée. Depuis le 27/12/2026, au téléphone, la première section est ouverte et les autres se déplient.
 * Les trois pages d'engagement ont leur propre mise en page depuis le 27/12/2026 (ui/engagements.tsx). */
import { Text, View } from "react-native";
import { router, Stack } from "expo-router";
import { dateFr } from "@repere/core";
import { LienSortant } from "../lib/composants";
import type { SectionTexte, TextePublic } from "../lib/textes-publics";
import { couleurs, PAS, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { LienFleche } from "./liens-premium";
import { Page, Question } from "./page";
import { niveauTitre } from "./titre";
import { Volet, Volets } from "./volet";

/* Les textes publics qui se renvoient l'un à l'autre (26/12/2026). Écrits en toutes lettres : tests/parcours.test.mjs lit ces adresses. */
const INTERNES: Record<string, () => void> = {
  "/correction": () => router.push("/correction"), "/incidents": () => router.push("/incidents"), "/accessibilite": () => router.push("/accessibilite"),
  "/gouvernance": () => router.push("/gouvernance"), "/convention": () => router.push("/convention"),
  "/mentions-legales": () => router.push("/mentions-legales"), "/confidentialite": () => router.push("/confidentialite"),
  "/kit-media": () => router.push("/kit-media"), "/manifeste": () => router.push("/manifeste"), "/charte-de-refus": () => router.push("/charte-de-refus"), "/neutralite-2027": () => router.push("/neutralite-2027"),
  "/sources": () => router.push("/sources"), "/donnees-etat": () => router.push("/donnees-etat"),
};

function Entree({ signe, texte }: { signe: string; texte: string }) {
  return (
    <View style={{ flexDirection: "row", gap: PAS * 2 }}>
      <Text style={[TYPO.corps, { color: couleurs.sourd, minWidth: PAS * 6 }]}>{signe}</Text>
      <Text style={[TYPO.corps, { flex: 1 }]}>{texte.replace(/ ([?!:;])/g, "\u00a0$1")}</Text>
    </View>
  );
}

function Contenu({ s }: { s: SectionTexte }) {
  return (
    <>
          {s.puces?.map(p => <Entree key={p} signe="•" texte={p} />)}
          {s.numeros?.map((p, i) => <Entree key={p} signe={`${i + 1}.`} texte={p} />)}
          {s.paragraphes?.map(p => <Text key={p} style={TYPO.corps}>{p}</Text>)}
          {s.liens?.map(l => (INTERNES[l.url]
            ? <LienFleche key={l.url} texte={l.texte} onPress={INTERNES[l.url]} />
            : <LienSortant key={l.url} url={l.url} texte={l.texte} />))}
    </>
  );
}

/* Les sections d'un texte, partagées avec le hub Présidentielle 2027. `volets` : une ligne par section ; celles qui ne portent que des liens restent ouvertes. */
export function SectionsTexte({ sections, sansTitre = false, volets = false }: { sections: SectionTexte[]; sansTitre?: boolean; volets?: boolean }) {
  if (volets) return <Volets>{sections.map((s, i) => <Volet key={s.titre} titre={s.titre} ouvert={i === 0 || !(s.puces || s.numeros || s.paragraphes)}><Contenu s={s} /></Volet>)}</Volets>;
  return (
    <>
      {sections.map(s => (
        <View key={s.titre} style={{ gap: PAS * 2 }}>
          {sansTitre ? null : <Text style={TYPO.section} {...niveauTitre(2)}>{s.titre}</Text>}
          <Contenu s={s} />
        </View>
      ))}
    </>
  );
}

export function PageTexte({ cle, texte: t }: { cle: string; texte: TextePublic }) {
  useTheme();
  return (
    <Page sansDate colonnes={false}>
      <Stack.Screen options={{ title: t.etiquette }} />
      <View testID={`texte-${cle}`} style={{ maxWidth: 720, width: "100%", gap: PAS * 6 }}>
        <Question etiquette={t.etiquette} question={t.titre} />
        {t.intro.map(p => <Text key={p} style={TYPO.corps}>{p}</Text>)}
        <SectionsTexte volets sections={t.sections} />
        <Text style={TYPO.micro}>{`Texte mis à jour le ${dateFr(t.maj)}.`}</Text>
      </View>
    </Page>
  );
}
