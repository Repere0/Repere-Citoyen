/* DÉLIBÉRATIONS RÉCENTES (porteur, 09/12/2026, 15 h 36) : la section de la page Commune, au téléphone et au bureau.
 * - Chargement à la demande : le paquet du département n'est demandé qu'ici, au montage de la section (page Commune),
 *   jamais au lancement de l'application ; tri et filtre dans le navigateur (deliberationsCommune, @repere/core).
 * - Cinq délibérations, la plus récente d'abord, puis « Voir 5 de plus » ; date en toutes lettres, objet sur deux
 *   lignes, « Voir l'acte » quand la source donne l'acte, sinon « Voir le jeu de données ».
 * - Recherche (mots de l'objet, sans accents) et thèmes à règle fixe et lisible (Budget, Urbanisme, Personnel, Écoles et
 *   enfance) : aucune machine ne classe ni ne résume.
 * - Une commune qui ne publie pas ses délibérations en données ouvertes n'a pas de section (jamais une liste vide,
 *   invariant 5 ; et l'accueil du téléphone tient en 2 écrans). Portails ouverts seulement (D28, ADR 0005). */
import { TitreDepliable } from "./titre-depliable";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { THEMES_DELIBERATION, dateFr, de, deliberationsCommune, deliberationsIntercommunalite, deliberationsNonDisponibles } from "@repere/core";
import { chargerDeliberations } from "../lib/donnees";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { FILET, CIBLE, PAS, POLICE, RAYON, TYPO, couleurs } from "../lib/theme";
import { TRAIT_FORT } from "../lib/palette";
import { enfonce } from "./mouvement";
import { LienFleche } from "./liens-premium";
import { SiteMairie } from "./site-mairie";
import { SquelettesListe } from "./squelette";
import { niveauTitre } from "./titre";

type Decision = { id: string; insee: string | null; date: string; numero: string; sujet: string; matiere: string | null; lien_source: string | null; jeu: string | null };
type Paquet = { v: number; maj: string; source: { producteur: string; schema: string }; decisions: Decision[]; epci?: Record<string, { nom: string | null; communes: string[]; licence?: string | null }> };
type Epci = { siren: string; nom: string; licence: string | null; decisions: Decision[] } | null;

/* La commune d'abord ; sans délibérations ouvertes, celles de son intercommunalité (porteur, 09/12/2026), dites comme
   telles. Une seule règle pour la carte, la section et l'écran. */
function choisir(paquet: Paquet | null, insee: string, options = {}): { decisions: Decision[]; epci: Epci } {
  const propres = deliberationsCommune(paquet, insee, options) as Decision[];
  if (deliberationsCommune(paquet, insee).length) return { decisions: propres, epci: null };
  const e = deliberationsIntercommunalite(paquet, insee, options) as Epci;
  const toutesEpci = deliberationsIntercommunalite(paquet, insee) as Epci;
  return toutesEpci ? { decisions: e ? e.decisions : [], epci: toutesEpci } : { decisions: [], epci: null };
}
/* La mention obligatoire : c'est l'intercommunalité qui a voté, pas la commune. */
function MentionEpci({ nom, commune }: { nom: string; commune: string }) {
  return <Text testID="deliberations-mention-epci" style={[TYPO.note, { fontFamily: POLICE.texteGras }]}>Votées par {nom}, l'intercommunalité dont {commune} fait partie : ce ne sont pas des décisions du conseil municipal {de(commune)}.</Text>;
}

const PAR_PAGE = 5;

/* Le paquet du département, demandé au montage seulement (une fois par session : chargerSocle le garde en mémoire). */
function usePaquet(dep: string) {
  const [paquet, setPaquet] = useState<Paquet | null>(null);
  const [etat, setEtat] = useState<"chargement" | "pret" | "absent">("chargement");
  useEffect(() => {
    let vivant = true;
    setEtat("chargement"); setPaquet(null);
    chargerDeliberations(dep).then(r => {
      if (!vivant) return;
      const p = r.donnees as Paquet | null;
      setPaquet(p); setEtat(p && Array.isArray(p.decisions) ? "pret" : "absent");
    }, () => { if (vivant) setEtat("absent"); });
    return () => { vivant = false; };
  }, [dep]);
  return { paquet, etat };
}

/* La question de l'écran suit ce qu'il montre : jamais « le conseil municipal » au-dessus d'actes de l'intercommunalité. */
export function useQuestionDeliberations(insee: string, dep: string) {
  const { paquet } = usePaquet(dep);
  return useMemo(() => (choisir(paquet, insee).epci ? "Ce qu'a voté votre intercommunalité" : "Ce qu'a voté le conseil municipal"), [paquet, insee]);
}

/* L'ACCUEIL DU TÉLÉPHONE (porteur, 09/12/2026 : « carte et écran dédié ») : le nombre et la dernière délibération, puis
   l'écran « Délibérations ». Rien sans délibérations ouvertes (accueil en 2 écrans). */
export function CarteDeliberations({ insee, dep, nom }: { insee: string; dep: string; nom: string }) {
  const { paquet, etat } = usePaquet(dep);
  const { decisions: toutes, epci } = useMemo(() => choisir(paquet, insee), [paquet, insee]);
  if (etat !== "pret" || !toutes.length) return null;
  const derniere = toutes[0];
  const qui = epci ? `Délibérations de votre intercommunalité` : "Délibérations du conseil municipal";
  return (
    <Pressable testID="carte-deliberations" onPress={() => router.push("/deliberations")} accessibilityRole="link"
      accessibilityLabel={`${qui}${epci ? ", " + epci.nom : ""} : ${toutes.length} dans les données ouvertes. La dernière, le ${dateFr(derniere.date)} : ${derniere.sujet}. Voir les délibérations.`}
      style={({ pressed }) => [{ gap: PAS * 2, padding: PAS * 4, borderRadius: RAYON.carte, borderWidth: 1, borderColor: FILET.n2, backgroundColor: couleurs.carte }, pressed && enfonce(true)]}>
      <Text style={TYPO.etiquette}>{qui}</Text>
      {epci ? <Text style={TYPO.note} numberOfLines={2}>Votées par {epci.nom}, pas par la commune.</Text> : null}
      <Text style={TYPO.corps} numberOfLines={2}><Text style={{ fontFamily: POLICE.texteGras }}>{dateFr(derniere.date)}</Text> · {derniere.sujet}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: PAS * 2 }}>
        <Text style={TYPO.note}>{toutes.length.toLocaleString("fr-FR")} délibération{toutes.length > 1 ? "s" : ""} en données ouvertes</Text>
        <Text style={TYPO.lien}>Voir →</Text>
      </View>
    </Pressable>
  );
}

export function DeliberationsRecentes({ insee, dep, nom, saisieInitiale = "", court = false, ecran = false }: { insee: string; dep: string; nom: string; saisieInitiale?: string; court?: boolean; ecran?: boolean }) {
  const { paquet, etat } = usePaquet(dep);
  /* 15/12/2026 (audit V4, R2) : ouverte depuis la recherche générale, la liste arrive déjà filtrée par le mot cherché. */
  const [saisie, setSaisie] = useState(saisieInitiale);
  const [theme, setTheme] = useState<string | null>(null);
  const [nombre, setNombre] = useState(PAR_PAGE);

  const { decisions: toutes, epci } = useMemo(() => choisir(paquet, insee), [paquet, insee]);
  const filtrees = useMemo(() => choisir(paquet, insee, { saisie, theme }).decisions, [paquet, insee, saisie, theme]);
  useEffect(() => { setNombre(PAR_PAGE); }, [saisie, theme, insee]);

  const sansLicence = !!(paquet as { sans_licence?: string[] } | null)?.sans_licence?.includes(insee);
  /* Sur l'écran dédié, le titre de la page le dit déjà. */
  const titre = ecran && !epci ? null : <Text style={TYPO.section} {...niveauTitre(2)}>{epci ? "Délibérations de votre intercommunalité" : "Délibérations publiées"}</Text>;
  if (etat === "chargement") return <View testID="deliberations" style={{ gap: PAS * 3 }}>{titre}<SquelettesListe n={2} hauteur={56} /></View>;
  /* Sans délibérations ouvertes pour cette commune (la grande majorité) ou sans paquet : AUCUNE section (09/12/2026). Une
     phrase d'absence ajoutait 80 px et faisait passer l'accueil du téléphone à 2,1 écrans (règle « 2 écrans au plus »,
     méga-bench UX). Ce n'est pas une forme vide (invariant 5) : la section n'existe pas, comme l'actualité locale hors
     des communes pilotes. Le catalogue des sources (docs/DATA-CATALOG.md) dit quelles communes sont couvertes. */
  /* 15/12/2026 (porteur : « une réponse pour chaque commune ») : sur la page de la commune à l'ordinateur et sur l'écran
     « Délibérations », la section DIT qu'elle n'a rien, plutôt que de disparaître (les 1 252 communes non couvertes sur
     1 266, mesuré le 15/12). La carte de l'accueil du téléphone garde sa règle des 2 écrans (CarteDeliberations). Même
     phrase que la recherche ; aucune page de mairie n'est lue (ADR 0005). */
  if (etat === "absent" || !toutes.length) {
    /* 25/12/2026 (porteur) : quatre temps — le fait, la raison, le démenti, la suite. Jamais « aucune délibération ». */
    const v = deliberationsNonDisponibles(nom, etat === "pret", sansLicence);
    return (
      <View testID="deliberations-absentes" style={{ gap: PAS * 2 }}>
        {titre}
        {/* Dans « Ma commune » à l'ordinateur (écran sans défilement) : le fait, le démenti, et la suite à un geste. */}
        {court ? <><Text style={TYPO.note}>{v.fait} {v.dementi}</Text><LienFleche gras testID="vers-deliberations" texte="Pourquoi, et où les trouver" onPress={() => router.push("/deliberations")} /></> : <>
        <Text style={TYPO.corps}>{v.fait}</Text>
        <Text style={TYPO.note}>{v.raison} {v.dementi}</Text>
        <Text style={TYPO.note}>{v.suite}</Text>
        <SiteMairie insee={insee} toujours />
        <LienFleche testID="vers-couverture" icone="grid-outline" texte={`Ce que Repère a pour ${nom}`} onPress={() => router.push("/donnees-etat")} />
        </>}
      </View>
    );
  }
  const visibles = filtrees.slice(0, nombre);
  /* La licence de CHAQUE commune (26/12/2026, invariant 4) ; un paquet gardé d'avant n'en porte pas : rien n'est affirmé. */
  const licence = epci ? epci.licence : (paquet as { licences?: Record<string, string[]> } | null)?.licences?.[insee]?.join(", ");
  return (
    <View testID="deliberations" style={{ gap: PAS * 3 }}>
      {titre}
      {epci ? <MentionEpci nom={epci.nom} commune={nom} /> : null}
      <Text testID="phrase-deliberations" style={TYPO.corps}>{toutes.length > 1
        ? `${toutes.length.toLocaleString("fr-FR")} délibérations ${epci ? "de l'intercommunalité" : "du conseil municipal"} publiées, du ${dateFr(toutes[toutes.length - 1].date)} au ${dateFr(toutes[0].date)}.`
        : `Une délibération ${epci ? "de l'intercommunalité" : "du conseil municipal"} publiée, le ${dateFr(toutes[0].date)}.`}{sansLicence && !epci ? " La commune en met d'autres en ligne sans déclarer de licence : Repère ne les reprend pas." : ""}</Text>
      <TextInput testID="deliberations-recherche" value={saisie} onChangeText={setSaisie} placeholder="Chercher dans les délibérations"
        placeholderTextColor={couleurs.sourd} accessibilityLabel={`Chercher dans les délibérations ${nom.startsWith("Le ") ? "du " + nom.slice(3) : "de " + nom}`}
        style={[TYPO.corps, { minHeight: CIBLE, paddingHorizontal: PAS * 3, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: TRAIT_FORT, color: couleurs.encre }]} />
      {/* 26/12/2026 (porteur) : les thèmes sur une ligne qui glisse ; repliés sur trois, ils poussaient la première délibération à 488 px. */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: PAS * 2, paddingRight: PAS * 4 }} style={{ flexGrow: 0 }} accessibilityRole="radiogroup" aria-label="Thème des délibérations">
        {[{ cle: null as string | null, libelle: "Tous" }, ...THEMES_DELIBERATION.map(t => ({ cle: t.cle as string | null, libelle: t.libelle }))].map(t => {
          const on = theme === t.cle;
          return (
            <Pressable key={t.libelle} testID="deliberations-theme" onPress={() => setTheme(t.cle)} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on}
              style={({ pressed }) => [{ minHeight: CIBLE, justifyContent: "center", paddingHorizontal: PAS * 3, borderRadius: RAYON.pastille, borderWidth: 1,
                borderColor: on ? couleurs.encre : couleurs.trait, backgroundColor: on ? couleurs.encre : "transparent" }, pressed && enfonce(true)]}>
              <Text style={[TYPO.note, { color: on ? couleurs.sol : couleurs.encre, fontFamily: POLICE.texteGras }]}>{t.libelle}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {!filtrees.length ? (
        <Text testID="deliberations-aucune" style={TYPO.note}>Aucune délibération ne correspond{saisie.trim() ? ` à « ${saisie.trim()} »` : ""}{theme ? " dans ce thème" : ""}.</Text>
      ) : visibles.map((d, i) => (
        <View key={d.id} testID="deliberation" style={{ gap: 0, paddingTop: i ? PAS * 2 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: couleurs.trait }}>
          <TitreDepliable texte={d.sujet} style={TYPO.corps} />
          {/* La date et le lien sur une même ligne (09/12/2026 : 1 092 px pour la section au téléphone, trop haut). */}
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: PAS * 3 }}>
            <Text style={TYPO.micro}>{dateFr(d.date)}{d.numero && !/^[0-9a-f]{8}-/i.test(d.numero) ? ` · n° ${d.numero}` : ""}</Text>
            {d.lien_source ? <LienFleche inline gras testID="deliberation-acte" texte="Voir l'acte" onPress={() => { ouvrirLien(d.lien_source); }} />
              : d.jeu ? <LienFleche inline gras testID="deliberation-jeu" texte="Le jeu de données" onPress={() => { ouvrirLien(d.jeu); }} /> : null}
          </View>
        </View>
      ))}
      {filtrees.length > nombre ? (
        <Pressable onPress={() => setNombre(n => n + PAR_PAGE)} accessibilityRole="button" accessibilityLabel="Voir 5 délibérations de plus"
          style={({ pressed }) => [{ minHeight: CIBLE, alignSelf: "flex-start", justifyContent: "center" }, pressed && enfonce(true)]}>
          <Text style={TYPO.lien}>Voir 5 de plus</Text>
        </Pressable>
      ) : null}
      <Text style={TYPO.micro}>Source : délibérations publiées par {epci ? epci.nom : "la commune"} en données ouvertes{licence ? ` (${licence})` : ""}, relevées par Repère le {dateFr(paquet!.maj)}. Le texte de l'acte n'est pas repris.</Text>
    </View>
  );
}
