/* « DERNIÈRES PUBLICATIONS » SUR L'ACCUEIL (V13, bloc D, 30/10/2026).
 *
 * Donner une raison de revenir sans compte ni traceur : montrer ce qui a change.
 * Source : uniquement ce qui est deja publie et date — les scrutins solennels du
 * catalogue (scrutins.json) et les faits de la redaction (evenements.json). Aucune
 * donnee nouvelle, aucun resume ecrit ici.
 *
 * REGLES :
 * - les trois entrees les plus recentes, par date decroissante, avec leur anciennete ;
 * - la carte n'apparait que si la plus recente a moins de 7 jours. Sinon elle est
 *   masquee : la brief demandait « Prochaine publication : [jour prevu] » si c'etait
 *   deductible, et aucun calendrier de publication n'existe dans les donnees ;
 * - la date affichee est celle du fait (le vote, la decision), dite comme telle, et non
 *   une date de publication par Repere, que les fichiers ne portent pas entree par entree.
 * L'accueil est toujours sombre : la carte lit la palette sombre. */
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { enfonce } from "./mouvement";
import { CIBLE } from "../lib/theme";
import { ageReleve, dateFr, titreLisible } from "@repere/core";
import { chargerCatalogueScrutins, chargerEvenements } from "../lib/donnees";
import { PAS, RAYON, couleurs } from "../lib/theme";
import { ilYa } from "./fraicheur";
import { niveauTitre } from "./titre";

/* 09/11/2026 : l'accueil suit le thème (maquettes Stitch) ; la carte aussi. */
const D = couleurs;
export const RECENT_JOURS = 7;

type Entree = { cle: string; d: string; quoi: string; texte: string };

export function dernieres(scrutins: { n: string; d: string; t: string }[], evenements: { id: string; d: string; t: string }[], n = 3): Entree[] {
  const tout: Entree[] = [
    ...scrutins.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.d)).map(x => ({ cle: "s" + x.n, d: x.d, quoi: "Vote à l'Assemblée", texte: titreLisible(x.t) })),
    /* Les faits de la redaction qui sont aussi des scrutins ne sont pas comptes deux fois. */
    ...evenements.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.d) && !x.id.startsWith("scrutin-")).map(x => ({ cle: "e" + x.id, d: x.d, quoi: "Fait publié", texte: x.t })),
  ];
  return tout.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : a.cle < b.cle ? 1 : -1)).slice(0, n);
}

export function DernieresPublications({ n = 3, compact = false }: { n?: number; compact?: boolean }) {
  const [liste, setListe] = useState<Entree[]>([]);
  useEffect(() => {
    let vivant = true;
    Promise.all([chargerCatalogueScrutins(), chargerEvenements()]).then(([c, e]) => {
      if (!vivant) return;
      const sc = c.donnees ? ((c.donnees as { scrutins?: { n: string; d: string; t: string }[] }).scrutins || []) : [];
      const ev = e.donnees ? ((e.donnees as { r?: { id: string; d: string; t: string }[] }).r || []) : [];
      setListe(dernieres(sc, ev, n));
    }).catch(() => {});
    return () => { vivant = false; };
  }, [n]);
  const age0 = liste.length ? ageReleve(liste[0].d) : null;
  if (age0 === null || age0 < 0 || age0 >= RECENT_JOURS) return null;
  return (
    <View testID="dernieres-publications" style={{ gap: PAS * 3, padding: PAS * 4, borderRadius: RAYON.carte, backgroundColor: D.carte }}>
      <Text style={{ fontSize: 14, fontWeight: "600", color: D.sourd }} {...niveauTitre(2)}>Dernières publications</Text>
      {liste.map(x => {
        const age = ageReleve(x.d);
        return (
          /* 16/12/2026 (brief UI/UX, chantier 1) : chaque publication ouvre sa page (le scrutin, ou les actualités), où son
             titre est écrit en entier ; le nom du lien porte le titre entier (lecteur d'écran). Le titre visible garde deux
             lignes au plus : l'accueil tient en deux écrans (plafond de 1 280 px à Melun, ADR 0026), et un « Lire tout »
             par entrée l'aurait dépassé (1 321 px mesurés sur la CI). */
          <Pressable key={x.cle} testID="publication" accessibilityRole="link"
            accessibilityLabel={`${x.quoi}, ${dateFr(x.d)} : ${x.texte}. Ouvrir`}
            onPress={() => x.cle.startsWith("s") ? router.push({ pathname: "/scrutins", params: { n: x.cle.slice(1) } }) : router.push("/actus")}
            style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
            <View style={{ flex: 1, gap: 2 }}>
              {/* « compact » (porteur, 10/12/2026, accueil en deux écrans) : la date du fait seule, sur une ligne. */}
              <Text style={{ fontSize: 14, color: D.sourd }}>{x.quoi} · {dateFr(x.d)}{!compact && age !== null && age >= 0 ? ` · ${ilYa(age)}` : ""}</Text>
              <Text style={{ fontSize: 16, lineHeight: 22, color: D.encre, fontWeight: "500" }} numberOfLines={2}>{x.texte}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={D.sourd} accessible={false} importantForAccessibility="no" />
          </Pressable>
        );
      })}
    </View>
  );
}
