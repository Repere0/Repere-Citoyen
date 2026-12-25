/* UN TEXTE PUBLIC DE REPÈRE (25/12/2026) : manifeste, charte de refus. Des phrases courtes, un titre par idée, rien à déplier. */
import { Text, View } from "react-native";
import { Stack } from "expo-router";
import { dateFr } from "@repere/core";
import { LienSortant } from "../lib/composants";
import { textePublic, type CleTexte, type SectionTexte } from "../lib/textes-publics";
import { couleurs, PAS, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { Page, Question } from "./page";
import { niveauTitre } from "./titre";

function Entree({ signe, texte }: { signe: string; texte: string }) {
  return (
    <View style={{ flexDirection: "row", gap: PAS * 2 }}>
      <Text style={[TYPO.corps, { color: couleurs.sourd, minWidth: PAS * 6 }]}>{signe}</Text>
      <Text style={[TYPO.corps, { flex: 1 }]}>{texte}</Text>
    </View>
  );
}

/* Les sections d'un texte, partagées avec le hub Présidentielle 2027. */
export function SectionsTexte({ sections }: { sections: SectionTexte[] }) {
  return (
    <>
      {sections.map(s => (
        <View key={s.titre} style={{ gap: PAS * 2 }}>
          <Text style={TYPO.section} {...niveauTitre(2)}>{s.titre}</Text>
          {s.paragraphes?.map(p => <Text key={p} style={TYPO.corps}>{p}</Text>)}
          {s.puces?.map(p => <Entree key={p} signe="•" texte={p} />)}
          {s.numeros?.map((p, i) => <Entree key={p} signe={`${i + 1}.`} texte={p} />)}
          {s.liens?.map(l => <LienSortant key={l.url} url={l.url} texte={l.texte} />)}
        </View>
      ))}
    </>
  );
}

export function PageTexte({ cle }: { cle: CleTexte }) {
  useTheme();
  const t = textePublic(cle);
  return (
    <Page sansDate colonnes={false}>
      <Stack.Screen options={{ title: t.etiquette }} />
      <View testID={`texte-${cle}`} style={{ maxWidth: 720, width: "100%", gap: PAS * 6 }}>
        <Question etiquette={t.etiquette} question={t.titre} />
        {t.intro.map(p => <Text key={p} style={TYPO.corps}>{p}</Text>)}
        <SectionsTexte sections={t.sections} />
        <Text style={TYPO.micro}>{`Texte mis à jour le ${dateFr(t.maj)}.`}</Text>
      </View>
    </Page>
  );
}
