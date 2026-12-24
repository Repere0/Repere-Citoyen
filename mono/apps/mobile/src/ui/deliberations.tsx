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
import { Pressable, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { THEMES_DELIBERATION, dateFr, de, deliberationsCommune } from "@repere/core";
import { chargerDeliberations } from "../lib/donnees";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { CIBLE, PAS, POLICE, RAYON, TYPO, couleurs } from "../lib/theme";
import { TRAIT_FORT } from "../lib/palette";
import { enfonce } from "./mouvement";
import { LienFleche } from "./liens-premium";
import { SquelettesListe } from "./squelette";
import { niveauTitre } from "./titre";

type Decision = { id: string; insee: string | null; date: string; numero: string; sujet: string; matiere: string | null; lien_source: string | null; jeu: string | null };
type Paquet = { v: number; maj: string; source: { producteur: string; schema: string }; decisions: Decision[] };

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

/* L'ACCUEIL DU TÉLÉPHONE (porteur, 09/12/2026 : « carte et écran dédié ») : le nombre et la dernière délibération, puis
   l'écran « Délibérations ». Rien sans délibérations ouvertes (accueil en 2 écrans). */
export function CarteDeliberations({ insee, dep, nom }: { insee: string; dep: string; nom: string }) {
  const { paquet, etat } = usePaquet(dep);
  const toutes = useMemo(() => deliberationsCommune(paquet, insee) as Decision[], [paquet, insee]);
  if (etat !== "pret" || !toutes.length) return null;
  const derniere = toutes[0];
  return (
    <Pressable testID="carte-deliberations" onPress={() => router.push("/deliberations")} accessibilityRole="link"
      accessibilityLabel={`Délibérations du conseil municipal : ${toutes.length} dans les données ouvertes. La dernière, le ${dateFr(derniere.date)} : ${derniere.sujet}. Voir les délibérations ${de(nom)}.`}
      style={({ pressed }) => [{ gap: PAS * 2, padding: PAS * 4, borderRadius: RAYON.carte, borderWidth: 1, borderColor: couleurs.trait, backgroundColor: couleurs.carte }, pressed && enfonce(true)]}>
      <Text style={TYPO.etiquette}>Délibérations du conseil municipal</Text>
      <Text style={TYPO.corps} numberOfLines={2}><Text style={{ fontFamily: POLICE.texteGras }}>{dateFr(derniere.date)}</Text> · {derniere.sujet}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: PAS * 2 }}>
        <Text style={TYPO.note}>{toutes.length.toLocaleString("fr-FR")} délibération{toutes.length > 1 ? "s" : ""} en données ouvertes</Text>
        <Text style={TYPO.lien}>Voir →</Text>
      </View>
    </Pressable>
  );
}

export function DeliberationsRecentes({ insee, dep, nom, saisieInitiale = "" }: { insee: string; dep: string; nom: string; saisieInitiale?: string }) {
  const { paquet, etat } = usePaquet(dep);
  /* 15/12/2026 (audit V4, R2) : ouverte depuis la recherche générale, la liste arrive déjà filtrée par le mot cherché. */
  const [saisie, setSaisie] = useState(saisieInitiale);
  const [theme, setTheme] = useState<string | null>(null);
  const [nombre, setNombre] = useState(PAR_PAGE);

  const toutes = useMemo(() => deliberationsCommune(paquet, insee) as Decision[], [paquet, insee]);
  const filtrees = useMemo(() => deliberationsCommune(paquet, insee, { saisie, theme }) as Decision[], [paquet, insee, saisie, theme]);
  useEffect(() => { setNombre(PAR_PAGE); }, [saisie, theme, insee]);

  const titre = <Text style={TYPO.section} {...niveauTitre(2)}>Délibérations récentes</Text>;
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
    return (
      <View testID="deliberations-absentes" style={{ gap: PAS * 2 }}>
        {titre}
        <Text style={TYPO.note}>{nom} ne publie pas ses délibérations en données ouvertes : Repère ne peut pas les afficher. Le site de la mairie les publie peut-être.</Text>
      </View>
    );
  }
  const visibles = filtrees.slice(0, nombre);
  return (
    <View testID="deliberations" style={{ gap: PAS * 3 }}>
      {titre}
      <Text style={TYPO.note}>{toutes.length.toLocaleString("fr-FR")} délibération{toutes.length > 1 ? "s" : ""} du conseil municipal dans les données ouvertes de la commune.</Text>
      <TextInput testID="deliberations-recherche" value={saisie} onChangeText={setSaisie} placeholder="Chercher dans les délibérations"
        placeholderTextColor={couleurs.sourd} accessibilityLabel={`Chercher dans les délibérations ${nom.startsWith("Le ") ? "du " + nom.slice(3) : "de " + nom}`}
        style={[TYPO.corps, { minHeight: CIBLE, paddingHorizontal: PAS * 3, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: TRAIT_FORT, color: couleurs.encre }]} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }} accessibilityRole="radiogroup" aria-label="Thème des délibérations">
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
      </View>
      {!filtrees.length ? (
        <Text testID="deliberations-aucune" style={TYPO.note}>Aucune délibération ne correspond{saisie.trim() ? ` à « ${saisie.trim()} »` : ""}{theme ? " dans ce thème" : ""}.</Text>
      ) : visibles.map((d, i) => (
        <View key={d.id} testID="deliberation" style={{ gap: 0, paddingTop: i ? PAS * 2 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: couleurs.trait }}>
          <TitreDepliable texte={d.sujet} style={TYPO.corps} />
          {/* La date et le lien sur une même ligne (09/12/2026 : 1 092 px pour la section au téléphone, trop haut). */}
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: PAS * 3 }}>
            <Text style={TYPO.micro}>{dateFr(d.date)}{d.numero ? ` · n° ${d.numero}` : ""}</Text>
            {d.lien_source ? <LienFleche gras testID="deliberation-acte" texte="Voir l'acte" onPress={() => { ouvrirLien(d.lien_source); }} />
              : d.jeu ? <LienFleche gras testID="deliberation-jeu" texte="Le jeu de données" onPress={() => { ouvrirLien(d.jeu); }} /> : null}
          </View>
        </View>
      ))}
      {filtrees.length > nombre ? (
        <Pressable onPress={() => setNombre(n => n + PAR_PAGE)} accessibilityRole="button" accessibilityLabel="Voir 5 délibérations de plus"
          style={({ pressed }) => [{ minHeight: CIBLE, alignSelf: "flex-start", justifyContent: "center" }, pressed && enfonce(true)]}>
          <Text style={TYPO.lien}>Voir 5 de plus</Text>
        </Pressable>
      ) : null}
      <Text style={TYPO.micro}>Source : délibérations publiées par la commune en données ouvertes (schéma SCDL), relevées par Repère le {dateFr(paquet!.maj)}. Le texte de l'acte n'est pas repris.</Text>
    </View>
  );
}
