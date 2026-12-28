/* COMBIEN DÉPENSE MON DÉPARTEMENT, MA RÉGION ? (porteur, 28/12/2026). Les comptes étaient déjà publiés avec ceux de la commune ; aucun écran ne les
 * montrait. Un sélecteur : ma commune, mon département, ma région. En tête la phrase, puis trois montants par habitant, puis la répartition.
 * Aucun autre territoire n'est cité : ni médiane, ni rang (invariant 3). */
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { budgetTerritoire, COMPETENCES, mentionPopulationComptes, montantCourt, chiffresComptes, rapports, dateFr } from "@repere/core";
import { AvecDonnees, insecable, Page, Question } from "../ui/page";
import { Carte, Vide } from "../lib/composants";
import { chargerComptesRegions } from "../lib/donnees";
import { PAS, POLICE, TYPO } from "../lib/theme";
import { Onglets } from "../ui/stitch";
import { BarreBudget, Depli, Tendance } from "../ui/visuels";
import { PastilleSource, type InfoSource } from "../ui/source";
import { VoirAussi } from "../ui/voir-aussi";
import { SignalerErreur } from "../ui/contact";
import { useMeta } from "../lib/meta";
import { useTheme } from "../lib/themeChoix";
import type { Ouvert } from "../lib/useCommune";

type Niveau = "dept" | "region";
/* Paris exerce les compétences d'une commune et d'un département. En Île-de-France, les trains relèvent d'Île-de-France Mobilités (code des transports, art. L1241-1). */
const COMPETENCES_PARIS = `${COMPETENCES.ville}, mais aussi les collèges, les aides sociales et la protection de l'enfance`;
const COMPETENCES_IDF = "les lycées, la formation professionnelle et le développement économique";
const CHOIX: { cle: "ville" | Niveau; texte: string }[] = [{ cle: "ville", texte: "Commune" }, { cle: "dept", texte: "Département" }, { cle: "region", texte: "Région" }];
const eur = (n: number | null) => (n === null ? null : `${n.toLocaleString("fr-FR").replace(/\s/g, "\u00a0")}\u00a0€`);

function Budget({ r, niveau }: { r: Ouvert; niveau: Niveau }) {
  const [regions, setRegions] = useState<Ouvert | null | undefined>(undefined);
  useEffect(() => {
    if (niveau !== "region" || regions) return undefined;
    let vivant = true;
    chargerComptesRegions().then((x: { donnees: unknown }) => { if (vivant) setRegions(x.donnees ?? null); }).catch(() => { if (vivant) setRegions(null); });
    return () => { vivant = false; };
  }, [niveau, regions]);
  const terr = r.index?.departements?.find((x: { code: string }) => x.code === r.d.dep) ?? null;
  const region = niveau === "region", code = region ? String(terr?.region_code ?? "") : String(r.d.dep);
  const nom: string = (region ? terr?.region : terr?.nom) ?? (region ? "Votre région" : `Département ${code}`);
  /* « de le », « à le » : les trois formes sont écrites. À Paris, ces comptes sont ceux de toute la Ville, pas d'un département à part. */
  const paris = !region && code === "75";
  const [le, du, au] = region ? ["la région", "de la région", "à la région"] : paris ? ["la Ville de Paris", "de la Ville de Paris", "à la Ville de Paris"] : ["le département", "du département", "au département"];
  if (region && regions === undefined) return <Text style={TYPO.note}>Lecture des comptes de la région…</Text>;
  const b = budgetTerritoire(region ? regions?.regions?.[code] : r.paquet?.comptes_departement, r.index?.agregats ?? [], niveau, code);
  const src = (region ? regions?.source : r.index?.sources?.comptes_departement) as InfoSource | undefined;
  /* Des comptes arrêtés depuis des années sont ceux d'une collectivité qui n'existe plus sous cette forme : jamais présentés comme actuels. */
  const anciens = !!b && !!src?.maj && Number(b.an) < Number(String(src.maj).slice(0, 4)) - 2;
  if (!b || !src?.url || anciens) return (
    <Vide icone="wallet-outline" titre={`Repère n'a pas de comptes récents ${du}.`} corps="Ce n'est pas un montant nul : la source ne les publie pas, ou la lecture a échoué."
      lien={{ texte: "Voir les comptes publiés par l'OFGL", url: `https://www.data.gouv.fr/datasets/comptes-des-${region ? "regions" : "departements"}-2012-2025/` }} />
  );
  const ch = chiffresComptes(b.ex), total = ch.depenses !== null ? montantCourt(ch.depenses) : null, detail = rapports(b.ex, niveau) as { l: string; v: string; d: string }[];
  const chiffres = [["Dépenses", b.hab.depenses], ["Investissement", b.hab.investissement], ["Dette", b.hab.dette]] as [string, number | null][];
  const calcul: InfoSource = { ...src, methode: "Repère calcule les parts sur 100 € et l'évolution d'une année sur l'autre, à partir des montants publiés." };
  return (
    <>
      <Text testID="phrase-territoire" style={TYPO.corps}>{insecable(`En ${b.an}, ${le} a dépensé ${eur(b.hab.depenses)} par habitant${total ? `, soit ${total.texte.replace(/ /g, "\u00a0")} au total` : ""}.`)}</Text>
      <Carte echelon={niveau} titre={nom} niveau={2}>
        <Text style={TYPO.note}>{`Par habitant, comptes ${b.an}`}</Text>
        <View testID="chiffres-territoire" style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 3, rowGap: PAS * 3 }}>
          {chiffres.map(([mot, v]) => (
            <View key={mot} role="group" accessible accessibilityLabel={`${mot} : ${eur(v) ?? "non renseigné"}${v === null ? "" : " par habitant"}`} style={{ flexGrow: 1, minWidth: 80 }}>
              <Text style={TYPO.note}>{mot}</Text>
              <Text style={v === null ? TYPO.note : [TYPO.stat, { fontSize: Math.min(TYPO.stat.fontSize, 26), lineHeight: Math.min(TYPO.stat.lineHeight, 32) }]}>{eur(v) ?? "Non renseigné"}</Text>
            </View>
          ))}
        </View>
        <PastilleSource source={src} />
        <Tendance parHabitant pct={b.tendance} an1={String(Number(b.an) - 1)} an2={b.an} />
        {b.repartition ? <BarreBudget parts={b.repartition} /> : null}
        <PastilleSource source={calcul} />
      </Carte>
      {b.paris ? <Text testID="note-paris" style={TYPO.note}>Depuis 2019, la Ville de Paris est à la fois commune et département : ce sont les mêmes comptes.</Text> : null}
      <Carte echelon={niveau} titre={region ? "Ce que décide la région" : `Ce que décide ${le}`}>
        <Text testID="competences-territoire" style={TYPO.corps}>{`Notamment ${paris ? COMPETENCES_PARIS : region && code === "11" ? COMPETENCES_IDF : COMPETENCES[niveau]}.`}</Text>
      </Carte>
      <Depli titre="Année par année">
        <Text style={TYPO.note}>Dépenses par habitant, telles que l'OFGL les publie. Les missions confiées {au} peuvent changer d'une année à l'autre.</Text>
        <View testID="annees-territoire">{b.annees.map((x: { an: string; depenses: number | null }) => (
          <View key={x.an} role="group" accessible accessibilityLabel={`${x.an} : ${eur(x.depenses)} par habitant`} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: PAS }}>
            <Text style={TYPO.corps}>{x.an}</Text><Text style={[TYPO.corps, { fontVariant: ["tabular-nums"] }]}>{eur(x.depenses)}</Text>
          </View>
        ))}</View>
      </Depli>
      <Depli titre="Comprendre ces chiffres">
        <Text style={TYPO.corps}>{`Budget principal seulement, ${mentionPopulationComptes(b.ex) ?? "population non renseignée"}. « Autres » : ce que la source ne détaille pas ici, dont les aides et les subventions.`}</Text>
        {detail.map(x => <Text key={x.l + x.v} style={TYPO.corps}><Text style={{ fontFamily: POLICE.texteGras }}>{`${x.l} : ${x.v}. `}</Text>{x.d}</Text>)}
      </Depli>
      <Text testID="source-territoire" selectable style={TYPO.micro}>{`Source : OFGL/DGFiP — Licence Ouverte 2.0 — mise à jour du ${src.maj ? dateFr(src.maj) : "date non publiée"}`}</Text>
      <VoirAussi ligne suites={[{ cle: "vers-elus-territoire", icone: "people-outline", texte: "Qui vote ce budget", aller: () => router.push({ pathname: "/qui-decide", params: { niveau } }) }]} />
      <SignalerErreur contexte={`le budget ${du}`} donnee={`Budget ${region ? "régional" : "départemental"} : ${nom}`} />
    </>
  );
}

export default function BudgetTerritoire() {
  useTheme();
  const p = useLocalSearchParams<{ niveau?: string }>();
  const niveau: Niveau = p.niveau === "region" ? "region" : "dept";
  useMeta("Combien dépensent mon département et ma région : dépenses, investissement et dette par habitant, d'après les comptes publiés par l'OFGL.");
  return (
    <AvecDonnees rendu={r => (
      <Page sansDate>
        <Stack.Screen options={{ title: "Budget du département et de la région" }} />
        <Question question={niveau === "region" ? "Budget de ma région" : "Budget de mon département"} />
        <Onglets testID="niveaux-budget" etiquette="Niveau du budget" valeurs={CHOIX} actif={niveau} choisir={c => (c === "ville" ? router.navigate("/finances") : router.setParams({ niveau: c }))} />
        <Budget key={niveau} r={r} niveau={niveau} />
      </Page>
    )} />
  );
}
