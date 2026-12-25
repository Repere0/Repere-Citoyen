/* LE BRIEFING DE LA SEMAINE (porteur, 09/12/2026, lot 2 de la V2).
 * Trois à cinq publications des 7 derniers jours (votes à l'Assemblée, délibérations de la commune, budgets du fil
 * validé), choisies par la règle fixe de @repere/core (briefingHebdo), écrite sous la liste : rien n'est trié par
 * importance (invariant 3). Moins de 3 : ce qu'il y a, et c'est dit ; aucune : une phrase vraie (invariant 5).
 * Fichiers chargés à la demande, au montage seulement (jamais au lancement de l'application). */
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LIBELLE_SORTE_BRIEFING, REGLE_BRIEFING, briefingHebdo, dateFr, deliberationsCommune, jourParis, phraseBriefing, titreLisible } from "@repere/core";
import { useProfil } from "../lib/profil";
import { chargerCatalogueScrutins, chargerDeliberations, chargerEvenements } from "../lib/donnees";
import { CIBLE, PAS, POLICE, RAYON, TYPO, couleurs } from "../lib/theme";
import { enfonce } from "./mouvement";
import { SquelettesListe } from "./squelette";
import { niveauTitre } from "./titre";
import { TitreDepliable } from "./titre-depliable";
import { Depli } from "./visuels";

type Element = { sorte: "vote" | "deliberation" | "budget"; d: string; texte: string; cle: string };

function ouvrir(e: Element) {
  if (e.sorte === "vote") router.push({ pathname: "/scrutins", params: { n: e.cle } });
  else if (e.sorte === "deliberation") router.push("/deliberations");
  else router.push("/actus");
}

/* Les publications de la semaine, choisies par la règle du cœur : null tant que les fichiers ne sont pas lus. */
export function useBriefing(insee: string | null, dep: string | null) {
  const [elements, setElements] = useState<Element[] | null>(null);
  useEffect(() => {
    let vivant = true;
    const jour = jourParis(new Date());
    /* Un fichier qui n'arrive pas ne bloque pas les autres : sa sorte est simplement absente. */
    const rien = { donnees: null };
    Promise.all([
      chargerCatalogueScrutins().catch(() => rien),
      chargerEvenements().catch(() => rien),
      insee && dep ? chargerDeliberations(dep).catch(() => rien) : Promise.resolve(rien),
    ]).then(([c, e, d]) => {
      if (!vivant) return;
      const scrutins = c.donnees ? ((c.donnees as { scrutins?: { n: string; d: string; t: string }[] }).scrutins || []).map(x => ({ ...x, t: titreLisible(x.t) })) : [];
      const evenements = e.donnees ? ((e.donnees as { r?: { id: string; d: string; t: string }[] }).r || []) : [];
      const deliberations = insee && d.donnees ? (deliberationsCommune(d.donnees as { decisions?: object[] }, insee) as { id: string; date: string; sujet: string }[]) : [];
      setElements(briefingHebdo({ aujourdhui: jour, scrutins, deliberations, evenements }).elements as Element[]);
    });
    return () => { vivant = false; };
  }, [insee, dep]);
  return elements;
}

/* 16/12/2026 (porteur, chantier 4.2) : des cartes au lieu d'une liste grise. Une icône par sorte (le nom de la sorte est
   toujours écrit), la date, le titre sur deux lignes avec « Lire tout » s'il est long, et un chevron : la carte entière
   mène à la fiche. La règle de choix reste écrite (« Rien n'est classé par importance », invariant 3) ; la méthode et les
   sources se déplient. */
const ICONE_SORTE: Record<Element["sorte"], keyof typeof Ionicons.glyphMap> = { vote: "checkbox-outline", deliberation: "document-text-outline", budget: "wallet-outline" };

export function BriefingHebdo({ insee, dep }: { insee: string | null; dep: string | null }) {
  const elements = useBriefing(insee, dep);
  return (
    <View testID="briefing-hebdo" style={{ gap: PAS * 3 }}>
      {elements === null ? <SquelettesListe n={3} /> : (
        <>
          <Text testID="briefing-phrase" style={[TYPO.corps, { fontFamily: POLICE.titre }]} {...niveauTitre(2)}>{phraseBriefing(elements.length)}</Text>
          {elements.map(e => (
            <View key={e.sorte + e.cle} testID="briefing-element"
              style={{ padding: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.trait }}>
              <TitreDepliable testID="briefing-titre" texte={e.texte} style={{ ...TYPO.corps, fontFamily: POLICE.texteMoyen, color: couleurs.encre }}
                lien={{ onPress: () => ouvrir(e), etiquette: `${LIBELLE_SORTE_BRIEFING[e.sorte]}, ${dateFr(e.d)} : ${e.texte}. Ouvrir la fiche`,
                  avant: (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2, marginBottom: PAS }}>
                      <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: couleurs.voile }}>
                        <Ionicons name={ICONE_SORTE[e.sorte]} size={15} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
                      </View>
                      <Text style={TYPO.note}>{LIBELLE_SORTE_BRIEFING[e.sorte]} · {dateFr(e.d)}</Text>
                    </View>
                  ) }} />
            </View>
          ))}
          <Text testID="briefing-regle" style={TYPO.micro}>Par date de publication. Rien n'est classé par importance.</Text>
          <Depli titre="Comment cette liste est faite">
            <Text style={TYPO.note}>{REGLE_BRIEFING}</Text>
            <Text style={TYPO.note}>Sources : scrutins publics de l'Assemblée nationale, délibérations publiées en données ouvertes, fil de Repère validé.</Text>
          </Depli>
        </>
      )}
    </View>
  );
}

/* SUR L'ACCUEIL DU TÉLÉPHONE (porteur, 09/12/2026, 22 h 10) : à la place du bandeau « Repère du jour », la même forme
   (étiquette, deux lignes, chevron) : le nombre de publications de la semaine et la plus récente ; un geste ouvre
   l'écran « Cette semaine », qui porte la liste et sa règle. La carte entière n'y tient pas (2 écrans au plus). */
export function BandeauSemaine({ insee, dep }: { insee: string | null; dep: string | null }) {
  const elements = useBriefing(insee, dep);
  const { profil } = useProfil();
  /* 23/12/2026 (ticket 212) : la place du bandeau est tenue pendant la lecture ; la page ne descend plus d'un coup. */
  if (elements === null) return <View style={{ minHeight: 51 }} />;
  const premier = elements[0];
  return (
    <Pressable testID="bandeau-semaine" onPress={() => router.push("/semaine")} accessibilityRole="button"
      /* 16/12/2026 (brief UI/UX, chantier 1) : la ligne visible tient sur une ligne et peut être coupée ; le nom du bouton
         la porte en entier (lecteur d'écran), et le bouton ouvre la liste où elle est écrite en entier. */
      accessibilityLabel={`Cette semaine : ${phraseBriefing(elements.length)}${premier ? ` La plus récente : ${LIBELLE_SORTE_BRIEFING[premier.sorte]}, ${dateFr(premier.d)} : ${premier.texte}.` : ""} Ouvrir la liste`}
      style={({ pressed }) => [{ minHeight: CIBLE, justifyContent: "center" }, enfonce(pressed)]}>
      <View style={{ minHeight: 32, paddingVertical: PAS, flexDirection: "row", alignItems: "center", gap: PAS * 2, borderBottomWidth: 1, borderBottomColor: couleurs.trait }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[TYPO.micro, { letterSpacing: 0.6, color: couleurs.sourd }]}>
            CETTE SEMAINE · {elements.length ? `${elements.length} PUBLICATION${elements.length > 1 ? "S" : ""}` : "RIEN À MONTRER"}
          </Text>
          {/* Une ligne à 16 px (l'accueil tient en 2 écrans) ; aux grands caractères, aucune coupe (règle UX-12 du bandeau). */}
          <Text numberOfLines={(profil?.tailleTexte ?? 16) >= 22 ? undefined : 1} style={[TYPO.note, { color: couleurs.encre }]}>
            {premier ? `${LIBELLE_SORTE_BRIEFING[premier.sorte]}, ${dateFr(premier.d)} : ${premier.texte}` : phraseBriefing(0)}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
      </View>
    </Pressable>
  );
}
