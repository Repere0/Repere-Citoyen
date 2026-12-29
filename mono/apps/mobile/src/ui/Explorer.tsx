/* L'EXPLORATEUR (porteur, 09/12/2026, lot 3 de la V2) : les comptes publiés de la commune, exercice par exercice, en
 * regard de la commune du milieu d'Île-de-France (dépenses totales seulement : le seul agrégat dont Repère pré-calcule
 * la médiane), et une recherche documentaire par mots-clés dans les délibérations de la commune et les scrutins publics.
 * Règles dans @repere/core (explorer.js) ; aucune IA, aucun rang, aucune année inventée (invariants 3, 4, 5).
 * Les fichiers de la recherche ne sont demandés qu'à la première saisie. */
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { AGREGAT_MEDIANE, THEMES_EXPLORATEUR, dateFr, de, deliberationsCommune, rechercheDocumentaire, population, serieBudget, titreLisible } from "@repere/core";
import { chargerAgregatsRegionaux, chargerCatalogueScrutins, chargerDeliberations, chargerScrutinsIndex } from "../lib/donnees";
import { phrasesMoyenne, type Moyenne } from "../lib/moyenne";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { FILET, CIBLE, PAS, POLICE, RAYON, TYPO, couleurs } from "../lib/theme";
import { TRAIT_FORT } from "../lib/palette";
import { enfonce } from "./mouvement";
import { niveauTitre } from "./titre";
import { useBureau } from "../lib/bureau";
import { PastilleSource } from "./source";
import type { InfoSource } from "./source";

type Region = { nom?: string; exercices?: Record<string, { mediane: number; n: number; total: number }> };
type Index = { agregats?: [string, string][]; departements?: { code: string; region?: string; region_code?: string | null }[] } | null;

function Puce({ texte, choisie, onPress }: { texte: string; choisie: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: choisie }} aria-pressed={choisie}
      style={({ pressed }) => [{ minHeight: CIBLE, justifyContent: "center", paddingHorizontal: PAS * 3, borderRadius: RAYON.pastille,
        borderWidth: 1, borderColor: choisie ? couleurs.encre : couleurs.trait, backgroundColor: choisie ? couleurs.encre : couleurs.carte }, enfonce(pressed)]}>
      <Text style={[TYPO.note, { fontFamily: POLICE.texteMoyen, color: choisie ? couleurs.sol : couleurs.encre }]}>{texte}</Text>
    </Pressable>
  );
}

const carte = { gap: PAS * 3, padding: PAS * 4, borderRadius: RAYON.carte, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: FILET.n2 } as const;

export function Explorer({ nom, insee, dep, fiche, index, source }: {
  nom: string; insee: string; dep: string; fiche: { comptes?: Record<string, unknown[]> } | null; index: Index; source: InfoSource | null;
}) {
  const agregats = (index && index.agregats) || [];
  const [agregat, setAgregat] = useState(AGREGAT_MEDIANE);
  const [annee, setAnnee] = useState<string | null>(null);
  const [theme, setTheme] = useState<string | null>(null);
  const [region, setRegion] = useState<Region | null>(null);
  const moi = index && index.departements ? index.departements.find(x => x.code === dep) : undefined;
  useEffect(() => {
    let vivant = true;
    chargerAgregatsRegionaux().then(r => {
      const regions = r.donnees ? (r.donnees as { regions?: Record<string, Region> }).regions : undefined;
      if (vivant && moi && moi.region_code && regions) setRegion(regions[moi.region_code] || null);
    }, () => {});
    return () => { vivant = false; };
  }, [moi && moi.region_code]); // eslint-disable-line react-hooks/exhaustive-deps

  const popDe = (an: string) => population((fiche && fiche.comptes ? fiche.comptes[an] : null) as never) as number | null;
  const serie = useMemo(() => serieBudget(fiche as never, agregat, region as never, insee), [fiche, agregat, region, insee]);
  const max = Math.max(1, ...serie.flatMap(p => [p.commune, p.mediane ?? 0]));
  const point = serie.find(p => p.an === annee) || serie[serie.length - 1];
  /* V10.1 P1-4 : la médiane de la strate de la commune pour l'exercice (serieBudget), avec les mêmes phrases que Finances. */
  const phrase = point && point.mediane !== null && point.strate && moi && moi.region
    ? phrasesMoyenne(nom, point.commune, { mediane: point.mediane, n: point.n ?? 0, total: 0, an: point.an, region: moi.region,
      strates: { [point.strate.cle]: { mediane: point.mediane, n: point.n ?? 0, total: 0 } } } as Moyenne,
      { insee, pop: popDe(point.an) }) : null;

  /* LA RECHERCHE : les fichiers à la première saisie seulement. */
  const [saisie, setSaisie] = useState("");
  const [fichiers, setFichiers] = useState<{ deliberations: { id: string; date: string; sujet: string; matiere?: string | null; lien_source?: string | null }[]; scrutins: { n: string; d: string; t: string }[] } | null>(null);
  const [demande, setDemande] = useState(false);
  useEffect(() => {
    if (!saisie.trim() || demande) return;
    setDemande(true);
    const rien = { donnees: null };
    /* 10/12/2026 (porteur, P0) : les votes cherchés sont TOUS les scrutins publics de la législature (scrutins-index.json,
       celui de la recherche générale), et non les douze du catalogue de l'accueil ; le catalogue reste le repli. */
    Promise.all([chargerDeliberations(dep).catch(() => rien), chargerScrutinsIndex().catch(() => rien), chargerCatalogueScrutins().catch(() => rien)]).then(([d, i, c]) => {
      const liste = (x: unknown) => ((x as { scrutins?: { n: string; d: string; t: string }[] } | null)?.scrutins || []);
      const index = liste(i.donnees);
      setFichiers({
        deliberations: d.donnees ? deliberationsCommune(d.donnees as { decisions?: object[] }, insee) as never : [],
        scrutins: (index.length ? index : liste(c.donnees)).map(x => ({ ...x, t: titreLisible(x.t) })),
      });
    });
  }, [saisie, demande, dep, insee]);
  const recherche = useMemo(() => fichiers ? rechercheDocumentaire({ saisie, theme, annee, deliberations: fichiers.deliberations, scrutins: fichiers.scrutins }) : null,
    [fichiers, saisie, theme, annee]);
  const annees = [...new Set(serie.map(p => p.an))].reverse();

  const { bureau } = useBureau();
  /* Ordinateur (porteur, 10/12/2026) : centré, 1 200 px au plus ; les comptes à gauche, la recherche à droite. */
  const grille = bureau ? { flexDirection: "row" as const, alignItems: "flex-start" as const, gap: PAS * 6 } : { gap: PAS * 6 };
  return (
    <View style={[{ gap: PAS * 6 }, bureau ? { width: "100%", maxWidth: 1200, alignSelf: "center" } : null]}>
      {/* FILTRES : l'année (le graphique et la recherche), le thème (la recherche). */}
      <View testID="explorer-filtres" style={{ gap: PAS * 2 }}>
        <Text style={TYPO.etiquette} {...niveauTitre(2)}>Année</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
          <Puce texte="Toutes" choisie={annee === null} onPress={() => setAnnee(null)} />
          {annees.map(a => <Puce key={a} texte={a} choisie={annee === a} onPress={() => setAnnee(a)} />)}
        </View>
      </View>

      <View style={grille}>
      <View testID="explorer-budget" style={[carte, bureau ? { flex: 1, minWidth: 0 } : null]}>
        <Text style={[TYPO.corps, { fontFamily: POLICE.titre }]} {...niveauTitre(2)}>Les comptes {de(nom)}, en euros par habitant</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
          {agregats.map((a, i) => <Puce key={a[0]} texte={a[0]} choisie={agregat === i} onPress={() => setAgregat(i)} />)}
        </View>
        {serie.length === 0 ? (
          <Text testID="explorer-budget-vide" style={TYPO.corps}>Les comptes publiés {de(nom)} ne donnent pas ce montant par habitant.</Text>
        ) : (
          <View role="group" style={{ gap: PAS * 3 }} accessible accessibilityLabel={serie.map(p => `${p.an} : ${p.commune} € par habitant${p.mediane !== null ? `, médiane des communes de sa taille ${p.mediane} €` : ""}`).join(" ; ")}>
            {serie.map(p => (
              <View key={p.an} testID="explorer-annee" style={{ gap: 2, opacity: annee && annee !== p.an ? 0.45 : 1 }}>
                <Text style={[TYPO.note, { fontFamily: POLICE.texteMoyen }]}>{p.an}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
                  <View style={{ height: 14, width: `${Math.max(2, (p.commune / max) * 70)}%`, backgroundColor: couleurs.encre, borderRadius: 3 }} />
                  <Text style={TYPO.donnee}>{p.commune.toLocaleString("fr-FR")} €</Text>
                </View>
                {p.mediane !== null ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
                    <View style={{ height: 14, width: `${Math.max(2, (p.mediane / max) * 70)}%`, backgroundColor: TRAIT_FORT, borderRadius: 3 }} />
                    <Text style={[TYPO.note, { color: couleurs.sourd }]}>médiane de sa strate {p.mediane.toLocaleString("fr-FR")} €</Text>
                  </View>
                ) : null}
              </View>
            ))}
            <Text style={TYPO.micro}>
              Seuls les exercices publiés sont montrés{serie.length > 1 ? " : une année absente n'a pas de comptes publiés" : ""}.
              {agregat === AGREGAT_MEDIANE
                ? region ? " En gris, la médiane des communes d'Île-de-France de la même taille (strates de la DGCL) pour le même exercice (calcul de Repère)." : " La médiane d'Île-de-France n'a pas pu être lue."
                : " La médiane d'Île-de-France n'est calculée que pour les dépenses totales."}
            </Text>
            {phrase ? <Text testID="explorer-phrase" style={TYPO.corps}>{point.an} · {phrase.position} {phrase.note}</Text> : null}
          </View>
        )}
        {source ? <PastilleSource court nom="Comptes" source={source} /> : null}
      </View>

      <View testID="explorer-recherche" style={[carte, bureau ? { flex: 1, minWidth: 0 } : null]}>
        <Text style={[TYPO.corps, { fontFamily: POLICE.titre }]} {...niveauTitre(2)}>Chercher dans les décisions</Text>
        <Text style={TYPO.note}>Les délibérations {de(nom)} publiées en données ouvertes et les scrutins publics de l'Assemblée nationale. Par mots-clés, sans intelligence artificielle.</Text>
        <TextInput autoComplete="off" inputMode="search" returnKeyType="search" testID="explorer-saisie" value={saisie} onChangeText={setSaisie} placeholder="Budget, école, voirie..." placeholderTextColor={couleurs.sourd}
          accessibilityLabel="Chercher par mots-clés dans les délibérations et les votes" autoCorrect={false}
          style={{ minHeight: CIBLE, borderWidth: 1, borderColor: TRAIT_FORT, borderRadius: 999, paddingHorizontal: 16, color: couleurs.encre, backgroundColor: couleurs.sol, fontSize: 16 }} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
          <Puce texte="Tous les thèmes" choisie={theme === null} onPress={() => setTheme(null)} />
          {THEMES_EXPLORATEUR.map(t => <Puce key={t.cle} texte={t.libelle} choisie={theme === t.cle} onPress={() => setTheme(t.cle)} />)}
        </View>
        {!saisie.trim() ? null : !recherche ? <Text style={TYPO.note}>Lecture des fichiers…</Text> : (
          <>
            {/* 10/12/2026 (porteur, P0) : « budget » à Paris ne trouvait rien, et la phrase laissait croire que les délibérations
                avaient été lues : Paris ne publie pas les siennes dans le format que Repère lit (schéma SCDL). On le dit. */}
            {fichiers && fichiers.deliberations.length === 0 ? (
              <Text testID="explorer-sans-deliberations" style={[TYPO.note, { color: couleurs.encre }]}>
                Les délibérations {de(nom)} ne sont pas encore publiées en données ouvertes dans un format que Repère sait lire : la recherche porte sur les {fichiers.scrutins.length.toLocaleString("fr-FR")} scrutins publics de l'Assemblée nationale.
              </Text>
            ) : null}
            {recherche.equivalences.length ? (
              <Text testID="explorer-equivalence" style={TYPO.note}>
                {recherche.equivalences.map(([m, e]) => `« ${m} » cherche aussi « ${e} » : l'Assemblée écrit « loi de finances », jamais « budget ».`).join(" ")}
              </Text>
            ) : null}
            <Text testID="explorer-compte" style={TYPO.note}>
              {recherche.total === 0 ? `${fichiers && fichiers.deliberations.length ? "Aucune délibération ni aucun vote" : "Aucun vote"} ne contient « ${saisie.trim()} »${annee ? ` en ${annee}` : ""}${theme ? " dans ce thème" : ""}.`
                : `${recherche.total} résultat${recherche.total > 1 ? "s" : ""}${recherche.total > recherche.resultats.length ? `, les ${recherche.resultats.length} plus récents affichés` : ""}, du plus récent au plus ancien.`}
            </Text>
            {recherche.resultats.map(x => (
              <Pressable key={x.sorte + x.cle} testID="explorer-resultat" accessibilityRole="link"
                onPress={() => x.sorte === "vote" ? router.push({ pathname: "/scrutins", params: { n: x.cle } }) : x.lien ? ouvrirLien(x.lien) : router.push("/deliberations")}
                style={({ pressed }) => [{ minHeight: CIBLE, gap: 2, justifyContent: "center" }, enfonce(pressed)]}>
                <Text style={TYPO.note}>{x.sorte === "vote" ? "Scrutin public de l'Assemblée" : "Délibération"} · {dateFr(x.d)}</Text>
                <Text style={TYPO.corps}>{x.extrait}</Text>
                <Text style={[TYPO.note, { color: couleurs.lien }]}>{x.sorte === "vote" ? "Voir le scrutin" : x.lien ? "Voir l'acte" : "Voir les délibérations"}</Text>
              </Pressable>
            ))}
          </>
        )}
      </View>
      </View>
    </View>
  );
}
