/* DÉLIBÉRATIONS RÉCENTES (porteur, 09/12/2026, 15 h 36) : la section de la page Commune, au téléphone et au bureau.
 * - Chargement à la demande : le paquet du département n'est demandé qu'ici, au montage de la section (page Commune),
 *   jamais au lancement de l'application ; tri et filtre dans le navigateur (deliberationsCommune, @repere/core).
 * - Cinq délibérations, la plus récente d'abord, puis « Voir 5 de plus » ; date en toutes lettres, objet sur deux
 *   lignes, « Voir l'acte » quand la source donne l'acte, sinon « Voir le jeu de données ».
 * - Recherche (mots de l'objet, sans accents) et thèmes à règle fixe et lisible (Budget, Urbanisme, Personnel, Écoles et
 *   enfance) : aucune machine ne classe ni ne résume.
 * - Doctrine du vide (invariant 5) : une commune qui ne publie pas ses délibérations en données ouvertes a une phrase
 *   vraie et un lien, jamais une liste vide. Portails ouverts seulement (D28, ADR 0005). */
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { THEMES_DELIBERATION, dateFr, deliberationsCommune } from "@repere/core";
import { chargerDeliberations } from "../lib/donnees";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { CIBLE, PAS, POLICE, RAYON, TYPO, couleurs } from "../lib/theme";
import { enfonce } from "./mouvement";
import { LienFleche } from "./liens-premium";
import { SquelettesListe } from "./squelette";
import { niveauTitre } from "./titre";

type Decision = { id: string; insee: string | null; date: string; numero: string; sujet: string; matiere: string | null; lien_source: string | null; jeu: string | null };
type Paquet = { v: number; maj: string; source: { producteur: string; schema: string }; decisions: Decision[] };

const PAR_PAGE = 5;
const URL_SCHEMA = "https://schema.data.gouv.fr/scdl/deliberations/";

export function DeliberationsRecentes({ insee, dep, nom, compact = false }: { insee: string; dep: string; nom: string; compact?: boolean }) {
  const [paquet, setPaquet] = useState<Paquet | null>(null);
  const [etat, setEtat] = useState<"chargement" | "pret" | "absent">("chargement");
  const [saisie, setSaisie] = useState("");
  const [theme, setTheme] = useState<string | null>(null);
  const [nombre, setNombre] = useState(PAR_PAGE);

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

  const toutes = useMemo(() => deliberationsCommune(paquet, insee) as Decision[], [paquet, insee]);
  const filtrees = useMemo(() => deliberationsCommune(paquet, insee, { saisie, theme }) as Decision[], [paquet, insee, saisie, theme]);
  useEffect(() => { setNombre(PAR_PAGE); }, [saisie, theme, insee]);

  const titre = <Text style={TYPO.section} {...niveauTitre(2)}>Délibérations récentes</Text>;
  if (etat === "chargement") return <View testID="deliberations" style={{ gap: PAS * 3 }}>{titre}<SquelettesListe n={2} hauteur={56} /></View>;
  if (etat === "absent" || !toutes.length) {
    return (
      <View testID="deliberations" style={{ gap: PAS * 2 }}>
        {titre}
        <Text testID="deliberations-vide" style={TYPO.corps}>
          {etat === "absent"
            ? "Les délibérations n'ont pas pu être chargées sur cet appareil."
            : `Repère montre les délibérations des communes qui les publient en données ouvertes ; ${nom} ne le fait pas encore sur un portail que Repère lit.`}
        </Text>
        <LienFleche gras texte="Le format des délibérations ouvertes (data.gouv.fr)" icone="open-outline" onPress={() => { ouvrirLien(URL_SCHEMA); }} />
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
        style={[TYPO.corps, { minHeight: CIBLE, paddingHorizontal: PAS * 3, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: couleurs.trait, color: couleurs.encre }]} />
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
        <View key={d.id} testID="deliberation" style={{ gap: PAS, paddingTop: i ? PAS * 3 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: couleurs.trait }}>
          <Text style={TYPO.micro}>{dateFr(d.date)}{d.numero ? ` · n° ${d.numero}` : ""}</Text>
          <Text style={TYPO.corps} numberOfLines={compact ? 2 : 3}>{d.sujet}</Text>
          {d.lien_source ? <LienFleche gras testID="deliberation-acte" texte="Voir l'acte" icone="document-text-outline" onPress={() => { ouvrirLien(d.lien_source); }} />
            : d.jeu ? <LienFleche gras testID="deliberation-jeu" texte="Voir le jeu de données" icone="open-outline" onPress={() => { ouvrirLien(d.jeu); }} /> : null}
        </View>
      ))}
      {filtrees.length > nombre ? (
        <Pressable onPress={() => setNombre(n => n + PAR_PAGE)} accessibilityRole="button" accessibilityLabel="Voir 5 délibérations de plus"
          style={({ pressed }) => [{ minHeight: CIBLE, alignSelf: "flex-start", justifyContent: "center" }, pressed && enfonce(true)]}>
          <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras, color: couleurs.accent }]}>Voir 5 de plus</Text>
        </Pressable>
      ) : null}
      <Text style={TYPO.micro}>Source : délibérations publiées par la commune en données ouvertes (schéma SCDL), relevées par Repère le {dateFr(paquet!.maj)}. Le texte de l'acte n'est pas repris.</Text>
    </View>
  );
}
