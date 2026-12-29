/* LA LISTE DES CANDIDATURES DÉCLARÉES (ADR 0038). La même ligne pour tous : nom, date, étiquette en gris, source. Ni photo, ni couleur, ni lien de
 * campagne, ni commentaire. */
import { Precisions, TextePrecision } from "./precisions";
import { Pressable, Text, View } from "react-native";
import { dateFr } from "@repere/core";
import { LienSortant } from "../lib/composants";
import { DATEES, enRetard, REFERENCE, RELUE_LE, RETRAITS, RETRAITS_DEPUIS, SANS_DATE, type SourceDatee } from "../lib/candidats-declares";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { CIBLE, couleurs, PAS, POLICE, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";
import { niveauTitre } from "./titre";

function Ligne({ id, nom, faits, source, autres = [] }: { id: string; nom: string; faits: string[]; source: SourceDatee; autres?: SourceDatee[] }) {
  return (
    <View>
    <Pressable testID={id} onPress={() => ouvrirLien(source.url)} accessibilityRole="link"
      accessibilityLabel={`${nom}. ${faits.join(". ")}. Source : ${source.nom}, ${dateFr(source.date)}, ouvre un site externe`}
      style={({ pressed }) => ({ minHeight: CIBLE, paddingVertical: PAS * 3, gap: 2, borderTopWidth: 1, borderTopColor: couleurs.trait, ...enfonce(pressed) })}>
      <Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.texteGras }]}>{nom}</Text>
      {faits.map(f => <Text key={f} style={TYPO.note}>{f}</Text>)}
      <Text style={[TYPO.note, { color: couleurs.lien }]}>{`Source : ${source.nom}, ${dateFr(source.date)} ↗`}</Text>
    </Pressable>
    {autres.map(s => (
      <Pressable key={s.url} testID="autre-source" onPress={() => ouvrirLien(s.url)} accessibilityRole="link" accessibilityLabel={`${nom}. Autre source : ${s.nom}, ${dateFr(s.date)}, ouvre un site externe`}
        style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
        <Text style={[TYPO.note, { color: couleurs.lien }]}>{`Autre source : ${s.nom}, ${dateFr(s.date)} ↗`}</Text>
      </Pressable>
    ))}
    </View>
  );
}

function Groupe({ titre, regle, children }: { titre: string; regle: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: PAS * 2 }}>
      <Text style={TYPO.section} {...niveauTitre(2)}>{titre}</Text>
      <Text style={TYPO.note}>{regle}</Text>
      <View>{children}</View>
    </View>
  );
}

export function CandidatsDeclares() {
  const ligne = (c: (typeof DATEES)[number]) => (
    <Ligne key={c.nom} id="candidat-declare" nom={`${c.prenom} ${c.nom}`} source={c.source} autres={c.autres} faits={[
      c.date ? `Déclaration : ${dateFr(c.date)}` : "Date non établie",
      c.etiquette ? `Se présente sous l'étiquette : ${c.etiquette}` : "Aucune étiquette indiquée",
      ...(c.condition ? ["Sous condition, d'après sa déclaration"] : []),
    ]} />
  );
  return (
    <View testID="candidats-declares" style={{ gap: PAS * 6 }}>
      <View testID="candidats-bandeau" style={{ gap: PAS * 2 }}>
        <Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.texteGras }]}>Liste non officielle — déclarations publiques. Liste officielle attendue mars 2027.</Text>
        {enRetard() ? <Text testID="candidats-retard" style={TYPO.corps}>{`Cette liste n'a pas été relue depuis le ${dateFr(RELUE_LE)}. Des candidatures ont pu être déclarées ou retirées depuis.`}</Text> : null}
        {/* 29/12/2026 (porteur, 18 h 54) : la date et la réserve restent visibles ; la règle de sélection passe dans une bulle. */}
        <Text style={TYPO.note}>{`Liste relue le ${dateFr(RELUE_LE)}. D'autres personnes ont pu se déclarer.`}</Text>
        <Precisions testID="precisions-candidats" titre="Comment cette liste est faite">
          <TextePrecision>Repère reprend les noms que LCP, la chaîne de l'Assemblée nationale, range parmi les candidatures annoncées, et ceux qu'au moins deux autres médias disent déclarés.</TextePrecision>
          <LienSortant url={REFERENCE.url} texte={`La liste de LCP, ${dateFr(REFERENCE.date)}`} />
        </Precisions>
      </View>
      <Groupe titre="Par date de déclaration" regle="De la plus ancienne à la plus récente. La date est celle où la personne s'est elle-même déclarée.">{DATEES.map(ligne)}</Groupe>
      <Groupe titre="Date non établie" regle="Par ordre alphabétique. Les sources lues donnent des dates différentes, ou aucune date précise.">{SANS_DATE.map(ligne)}</Groupe>
      <Groupe titre="Candidatures retirées" regle={`Relevées depuis le ${dateFr(RETRAITS_DEPUIS)}.`}>
        {RETRAITS.map(r => <Ligne key={r.nom} id="candidat-retire" nom={`${r.prenom} ${r.nom}`} faits={[`Retrait : ${dateFr(r.date)}`]} source={r.source} />)}
      </Groupe>
    </View>
  );
}
