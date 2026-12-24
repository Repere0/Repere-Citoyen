/* PARIS : LA VILLE ENTIÈRE, ET VOTRE ARRONDISSEMENT — 13/11/2026, en 17 unités depuis le 24/12/2026 (porteur).
 *
 * La page de Paris montre les données de la Ville entière (une seule commune, 75056). Cette carte laisse choisir Paris Centre ou un
 * arrondissement, du 5e au 20e : sa mairie, son maire, son conseil, son ou ses députés, et son budget voté.
 * BUDGET (ADR 0036) : jeu de la Ville sous ODbL, mention visible avec l'année réelle ; une année passée est dite comme telle (invariant 9).
 * Aucune comparaison entre arrondissements. Ce qui n'est pas publié est dit, jamais inventé (invariants 4 et 5). */
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { ARRONDISSEMENTS, euros, jourParis, mairieArrondissement, nomPropre, nomUnite, ordinalArrondissement, uniteParis, UNITES_PARIS } from "@repere/core";
import { couleurs, CIBLE, PAS, POLICE, RAYON, TYPO, ACCENTS } from "../lib/theme";
import { LienSortant } from "../lib/composants";
import { choisirArrondissement, useArrondissement } from "../lib/arrondissement";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { enfonce } from "./mouvement";
import { Pression } from "./pression";
import { niveauTitre } from "./titre";
import { DateDonnee } from "./fraicheur";
import { Depli } from "./visuels";
import { chargerDeputes, chargerParisArrondissements, chargerParisBudgets } from "../lib/donnees";

type Source = { producteur: string; url: string; releve_le?: string; mis_a_jour_le?: string | null };
type Membre = { nom: string; fonction?: string; conseil_de_paris?: boolean };
type Paris = {
  circonscriptions: { source: Source; methode: string; par_arrondissement: Record<string, string[]> } | null;
  maires: { source: Source; par_arrondissement: Record<string, { maire: string; fonction: string; debut: string | null }> } | null;
  conseils?: { source: Source; methode: string; par_unite: Record<string, Membre[]> } | null;
};
type Budgets = { exercice: number; source: Source & { licence_url: string }; unites: Record<string, { fonctionnement: number; investissement: number; total: number }> };
type Depute = { prenom: string; nom: string };
function useParis() {
  const [p, setP] = useState<{ paris: Paris | null; budgets: Budgets | null; deputes: Record<string, Depute>; lu: boolean }>({ paris: null, budgets: null, deputes: {}, lu: false });
  useEffect(() => {
    let vivant = true;
    Promise.all([chargerParisArrondissements().catch(() => null), chargerDeputes().catch(() => null), chargerParisBudgets().catch(() => null)]).then(([a, d, b]) => {
      if (vivant) setP({ paris: (a?.donnees as Paris) ?? null, budgets: (b?.donnees as Budgets) ?? null, deputes: ((d?.donnees as { deputes?: Record<string, Depute> }) ?? {}).deputes ?? {}, lu: true });
    });
    return () => { vivant = false; };
  }, []);
  return p;
}
const NON_PUBLIEES = "Données non publiées pour cet arrondissement";

export function ArrondissementParis() {
  const u = useArrondissement(), { paris, budgets, deputes, lu } = useParis();
  const mairie = u ? mairieArrondissement(u) : null;
  const maire = u ? paris?.maires?.par_arrondissement[String(u)] ?? null : null;
  const membres = u ? paris?.conseils?.par_unite[String(u)] ?? null : null;
  /* Paris Centre réunit quatre arrondissements : ses circonscriptions aussi. */
  const circos = u && paris?.circonscriptions ? [...new Set(ARRONDISSEMENTS.filter((a: number) => uniteParis(a) === u).flatMap((a: number) => paris.circonscriptions?.par_arrondissement[String(a)] ?? []))] as string[] : [];
  const noms = circos.map(c => ({ c, d: deputes[c] })).filter(x => x.d).sort((x, y) => Number(x.c.split("-")[1]) - Number(y.c.split("-")[1]));
  const ordinalCirco = (c: string) => ordinalArrondissement(Number(c.split("-")[1])).replace(/^1er$/, "1re");
  const b = u && budgets ? budgets.unites[String(u)] ?? null : null, passe = !!budgets && budgets.exercice < Number(jourParis(new Date()).slice(0, 4));
  return (
    <View testID="arrondissement-paris" style={{ gap: PAS, padding: PAS * 3, borderRadius: RAYON.carte, backgroundColor: couleurs.carte }}>
      <Text style={TYPO.etiquette} {...niveauTitre(2)}>Votre arrondissement</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: PAS * 2 }}
        accessibilityRole="radiogroup" accessibilityLabel="Arrondissement de Paris">
        <Puce texte="Tout Paris" actif={u === null} onPress={() => choisirArrondissement(null)} etiquette="Tout Paris, sans arrondissement" />
        {UNITES_PARIS.map((a: number) => (
          <Puce key={a} texte={a === 1 ? "Paris Centre" : ordinalArrondissement(a)} actif={u === a} onPress={() => choisirArrondissement(a)}
            etiquette={a === 1 ? "Paris Centre, du 1er au 4e arrondissement" : `${ordinalArrondissement(a)} arrondissement`} />
        ))}
      </ScrollView>
      {u && mairie && lu ? (
        <View style={{ gap: PAS * 4 }} accessibilityLiveRegion="polite">
          <View style={{ gap: PAS }}>
            <Text testID="unite-nom" style={TYPO.reponse}>{nomUnite(u)}</Text>
            <Text style={TYPO.corps}>Votre mairie de proximité : {mairie.nom.replace(/^Mairie/, "la mairie")}.</Text>
            {mairie.detail ? <Text style={TYPO.note}>{mairie.detail}</Text> : null}
            {maire && paris?.maires ? (
              <>
                <Text style={TYPO.corps}>{maire.fonction} : {nomPropre(maire.maire)}.</Text>
                <DateDonnee quoi="Répertoire national des élus" date={paris.maires.source.mis_a_jour_le ?? paris.maires.source.releve_le} url={paris.maires.source.url} />
              </>
            ) : <Text style={TYPO.note}>{`Maire d'arrondissement : ${NON_PUBLIEES.toLowerCase()}.`}</Text>}
          </View>

          <View testID="unite-budget" style={{ gap: PAS }}>
            <Text style={TYPO.etiquette} {...niveauTitre(3)}>{budgets && b ? `Budget voté ${budgets.exercice}` : "Budget"}</Text>
            {budgets && b ? (
              <>
                <Text style={[TYPO.stat, { fontVariant: ["tabular-nums"] }]}>{euros(b.total)}</Text>
                <Text style={TYPO.corps}>{`${euros(b.fonctionnement)} pour le fonctionnement et ${euros(b.investissement)} pour l'investissement, votés au budget primitif ${budgets.exercice}.`}</Text>
                <Text style={TYPO.note}>{`${passe ? `Ce sont des données ${budgets.exercice}, les dernières ouvertes par la Ville, pas le budget actuel. ` : ""}Cet argent vient de la Ville : un arrondissement ne lève pas d'impôt. Totaux : calcul Repère.`}</Text>
                <Pressable testID="mention-odbl-paris" onPress={() => ouvrirLien(budgets.source.licence_url)} accessibilityRole="link"
                  accessibilityLabel={`Source : Ville de Paris, Open Data Paris, licence ODbL, ${budgets.exercice}. Lire la licence, site externe`}
                  style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
                  <Text style={TYPO.note}>{"Source : Ville de Paris — Open Data Paris — "}<Text style={[TYPO.lien, { fontSize: TYPO.note.fontSize, lineHeight: TYPO.note.lineHeight }]}>ODbL</Text>{` — ${budgets.exercice}`}</Text>
                </Pressable>
                <LienSortant url={budgets.source.url} texte="Voir la donnée originale" etiquette="Voir la donnée originale : budgets d'arrondissement" />
              </>
            ) : <Text style={TYPO.note}>{`${NON_PUBLIEES}.`}</Text>}
          </View>

          <View testID="unite-conseil" style={{ gap: PAS }}>
            {membres && paris?.conseils ? (
              <Depli titre={`Le conseil d'arrondissement (${membres.length} membres)`}>
                {membres.map((m, i) => (
                  <View key={m.nom + i} role="group" style={{ paddingVertical: PAS * 2, borderTopWidth: i ? 1 : 0, borderTopColor: couleurs.trait }}>
                    <Text style={[TYPO.corps, { color: couleurs.encre }]}>{nomPropre(m.nom)}</Text>
                    <Text style={TYPO.note}>{[m.fonction || "Conseiller ou conseillère d'arrondissement", m.conseil_de_paris ? "siège aussi au Conseil de Paris" : ""].filter(Boolean).join(" ; ")}</Text>
                  </View>
                ))}
                <Text style={TYPO.note}>{`Ordre alphabétique. ${paris.conseils.methode}`}</Text>
                <DateDonnee quoi="Répertoire national des élus" date={paris.conseils.source.mis_a_jour_le ?? paris.conseils.source.releve_le} url={paris.conseils.source.url} />
              </Depli>
            ) : <Text style={TYPO.note}>{`Conseil d'arrondissement : ${NON_PUBLIEES.toLowerCase()}.`}</Text>}
          </View>

          {circos.length && noms.length === circos.length && paris?.circonscriptions ? (
            <View style={{ gap: PAS }}>
              <Text style={TYPO.corps}>
                {noms.length === 1
                  ? `À l'Assemblée : ${noms[0].d.prenom} ${noms[0].d.nom} (${ordinalCirco(noms[0].c)} circonscription).`
                  : `Ce territoire est partagé entre ${noms.length} circonscriptions : ${noms.map(x => `${x.d.prenom} ${x.d.nom} (${ordinalCirco(x.c)})`).join(", ")}. Votre député dépend de votre adresse.`}
              </Text>
              <Text style={TYPO.note}>{paris.circonscriptions.methode}</Text>
              <DateDonnee quoi="Bureaux de vote et circonscriptions" date={paris.circonscriptions.source.releve_le} url={paris.circonscriptions.source.url} />
            </View>
          ) : <Text style={TYPO.note}>Votre député n'est pas encore publié par Repère pour chaque arrondissement. Paris compte plusieurs circonscriptions : votre député dépend de votre adresse.</Text>}

          <View style={{ gap: PAS }}>
            <Text testID="unite-deliberations" style={TYPO.note}>{`Délibérations : ${NON_PUBLIEES.toLowerCase()}. La Ville les met en ligne en PDF, que Repère ne lit pas.`}</Text>
            <Text style={TYPO.note}>Les projets aidés par l'État sont publiés pour toute la Ville : ils sont sur la page de Paris.</Text>
            <LienSortant url="https://www.paris.fr" texte="Les mairies d'arrondissement, sur paris.fr" />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Puce({ texte, actif, onPress, etiquette }: { texte: string; actif: boolean; onPress: () => void; etiquette: string }) {
  return (
    <Pression onPress={onPress} etiquette={etiquette} role="radio" etat={{ checked: actif }}
      style={{ minHeight: CIBLE, minWidth: CIBLE, paddingHorizontal: PAS * 4, borderRadius: RAYON.pastille, alignItems: "center", justifyContent: "center",
        backgroundColor: actif ? ACCENTS.autorite : couleurs.voile }}>
      <Text style={{ fontSize: 16, fontFamily: POLICE.section, color: actif ? ACCENTS.surAutorite : couleurs.encre }}>{texte}</Text>
    </Pression>
  );
}
