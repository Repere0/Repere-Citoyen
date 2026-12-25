/* LES TRAVAUX DU SÉNAT : la carte d'une entrée, sa fiche détaillée, la ligne de source, les photos (16/12/2026).
 * Partagé par l'écran « Travaux du Sénat » et la fiche d'un sénateur. Cartes scannables : icône de la catégorie, date,
 * titre sur deux lignes avec « Lire tout » s'il est long (TitreDepliable), chevron ; la carte ouvre la fiche détaillée
 * (date, catégorie, organisme, sénateurs associés, résumé publié par le Sénat quand il existe, lien officiel, source). */
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { dateFr } from "@repere/core";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { chargerPhotoSenateur } from "../lib/donnees";
import type { PhotoElu } from "../lib/photos";
import { estDossier, lireAuteur, ligneSourceSenat, natureLisible, organismeLisible, type Dossier, type Entree, type SourceSenat } from "../lib/senat-travaux";
import { TitreDepliable } from "./titre-depliable";
import { Depli } from "./visuels";
import { enfonce } from "./mouvement";
import { ReleveAncien } from "./releve-ancien";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { niveauTitre } from "./titre";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";

export const ICONES: Record<string, keyof typeof Ionicons.glyphMap> = {
  seances: "mic-outline", textes: "document-text-outline", rapports: "reader-outline", auditions: "people-outline",
  enquetes: "search-outline", questions: "help-circle-outline", ordre: "calendar-outline", commissions: "briefcase-outline",
};
export const LIBELLES: Record<string, string> = {
  seances: "Séance publique", textes: "Texte", rapports: "Rapport", auditions: "Audition", enquetes: "Commission d'enquête",
  questions: "Question", ordre: "Ordre du jour", commissions: "Travaux en commission",
};

/* La ligne de source, visible sur chaque écran (condition 1 du porteur). */
export function SourceSenat({ source, releveLe, testID = "source-senat" }: { source?: SourceSenat | null; releveLe?: string | null; testID?: string }) {
  return (
    <View>
    <ReleveAncien quoi="Travaux du Sénat" date={releveLe} />
    <Pressable disabled={!source?.url} onPress={() => source?.url && ouvrirLien(source.url)} accessibilityRole={source?.url ? "link" : "text"}
      testID={testID} style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
      <Text style={TYPO.micro}>{ligneSourceSenat(source, releveLe)}</Text>
    </Pressable>
    </View>
  );
}

/* Ce que veut dire la date, par catégorie (porteur, 25/12/2026) : le Sénat publie le DÉPÔT d'un texte ou d'un rapport, la PUBLICATION d'une
   question au Journal officiel, le jour d'une réunion. La date de création d'une commission d'enquête n'est pas dans ces fichiers : jamais écrite. */
const DATE_DE: Record<string, [string, string]> = { textes: ["déposé le ", "Date de dépôt"], rapports: ["déposé le ", "Date de dépôt"], enquetes: ["rapport déposé le ", "Date de dépôt du rapport"],
  questions: ["publiée le ", "Publication au Journal officiel"] };
/* Sous-titre d'une entrée : la catégorie écrite, la date, et ce que la source publie de plus utile. */
function meta(e: Entree): string {
  const morceaux = [LIBELLES[e.cat] || e.cat, e.date ? (DATE_DE[e.cat]?.[0] || "") + dateFr(e.date) + (e.heure ? `, ${e.heure.replace(":", " h ")}` : "") : null];
  if (e.cat === "questions") morceaux.push(natureLisible(e.nature));
  if (e.cat === "textes" && e.role) morceaux.push(e.role);
  if ((e.cat === "rapports" || e.cat === "enquetes") && e.organisme && !/^CE\s/.test(e.organisme)) morceaux.push(e.organisme);
  return morceaux.filter(Boolean).join(" · ");
}

export function CarteTravail({ e, ouvrir }: { e: Entree; ouvrir: (e: Entree) => void }) {
  return (
    <View testID="carte-travail" {...({ dataSet: { date: `${e.date || ""} ${e.heure || ""}`.trim() } } as object)} style={{ padding: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.trait }}>
      <TitreDepliable testID="titre-travail" texte={e.titre} style={{ ...TYPO.corps, fontFamily: POLICE.texteMoyen, color: couleurs.encre }}
        lien={{ onPress: () => ouvrir(e), etiquette: `${meta(e)} : ${e.titre}. Ouvrir la fiche`,
          avant: (
            <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2, marginBottom: PAS }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: couleurs.voile }}>
                <Ionicons name={ICONES[e.cat] || "ellipse-outline"} size={15} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
              </View>
              <Text style={[TYPO.note, { flex: 1 }]}>{meta(e)}</Text>
            </View>
          ) }} />
    </View>
  );
}

/* Un dossier (25/12/2026) : le titre une seule fois, ce qu'est ce dossier et sa date de dépôt, puis une ligne par document. */
export function CarteDossier({ d, ouvrir }: { d: Dossier; ouvrir: (e: Entree) => void }) {
  const e = d.docs[0].e;
  const quoi = [LIBELLES[e.cat] || e.cat, e.date ? `déposé le ${dateFr(e.date)}` : null, organismeLisible(e.organisme)].filter(Boolean);
  return (
    <View testID="carte-dossier" role="group" accessibilityLabel={`${LIBELLES[e.cat]} : ${d.titre}`}
      {...({ dataSet: { date: e.date || "" } } as object)} style={{ padding: PAS * 4, gap: PAS * 2, borderRadius: RAYON.bloc, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.trait }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
        <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: couleurs.voile }}>
          <Ionicons name={ICONES[e.cat] || "ellipse-outline"} size={15} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
        </View>
        <Text style={[TYPO.note, { flex: 1 }]}>{e.cat === "enquetes" && /^CE\s/.test(e.organisme || "") ? `${quoi[2]} · rapport ${quoi[1]}` : quoi.join(" · ")}</Text>
      </View>
      <Text style={{ ...TYPO.corps, fontFamily: POLICE.texteMoyen, color: couleurs.encre }} testID="titre-dossier">{d.titre}</Text>
      <View>
        {d.docs.map((x, i) => (
          <Pressable key={x.e.url || i} testID="document-dossier" onPress={() => ouvrir(x.e)} accessibilityRole="link" accessibilityLabel={`${x.nature}, du dossier ${d.titre}. Ouvrir la fiche`}
            style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, borderTopWidth: 1, borderTopColor: couleurs.trait, ...enfonce(pressed) })}>
            <Text style={[TYPO.corps, { flex: 1 }]}>{x.nature}</Text>
            <Ionicons name="chevron-forward" size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
/* Une ligne d'une liste de travaux : une entrée, ou un dossier et ses documents. */
export const LigneTravail = ({ x, ouvrir }: { x: Entree | Dossier; ouvrir: (e: Entree) => void }) => (estDossier(x) ? <CarteDossier d={x} ouvrir={ouvrir} /> : <CarteTravail e={x} ouvrir={ouvrir} />);

/* La fiche détaillée d'une entrée. Les sénateurs rattachés ouvrent leur fiche ; les autres noms restent tels que publiés. */
export function DetailTravail({ e, fermer, noms, source, enquete }: { e: Entree | null; fermer: () => void; noms: Record<string, string>; source?: SourceSenat | null; enquete?: boolean }) {
  const marges = useSafeAreaInsets();
  if (!e) return null;
  const auteurs = (e.auteurs || []).map(a => lireAuteur(a, noms));
  const champ = (libelle: string, valeur?: string | null) => (valeur ? (
    <View style={{ gap: 2 }}><Text style={TYPO.micro}>{libelle}</Text><Text style={TYPO.corps}>{valeur}</Text></View>
  ) : null);
  return (
    <Modal aria-label={`${LIBELLES[e.cat] || e.cat} : ${e.titre}`} visible animationType="slide" onRequestClose={fermer}>
      <View testID="detail-travail" style={{ flex: 1, backgroundColor: couleurs.sol, paddingTop: marges.top + PAS * 3, paddingBottom: marges.bottom }}>
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: PAS * 6, gap: PAS * 3 }}>
          <Text style={[TYPO.etiquette, { flex: 1 }]}>{LIBELLES[e.cat] || e.cat}</Text>
          <Pressable onPress={fermer} accessibilityRole="button" accessibilityLabel="Fermer la fiche"
            style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
            <Ionicons name="close" size={24} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
          </Pressable>
        </View>
        <ScrollView {...MARQUE_DEFILEMENT} contentContainerStyle={{ width: "100%", maxWidth: 760, alignSelf: "center", padding: PAS * 6, gap: PAS * 4 }}>
          <Text style={TYPO.question} {...niveauTitre(1)}>{e.titre}</Text>
          {e.titre_long && e.titre_long !== e.titre ? <Text style={TYPO.note}>{e.titre_long}</Text> : null}
          {champ(DATE_DE[e.cat]?.[1] || "Date", e.date ? dateFr(e.date) + (e.heure ? `, ${e.heure.replace(":", " h ")}` : "") : null)}
          {champ("Type", e.type || natureLisible(e.nature) || e.categorie_agenda)}
          {champ("Organisme", organismeLisible(e.organisme))}
          {champ("Lieu", e.lieu)}
          {champ("État publié", e.etat || e.sort)}
          {champ("Ministère", e.ministere)}
          {champ("Réponse publiée au Journal officiel", e.reponse_le ? dateFr(e.reponse_le) : null)}
          {e.themes && e.themes.length ? champ("Thèmes publiés par le Sénat", e.themes.join(", ")) : null}
          {auteurs.length ? (
            <View style={{ gap: PAS }}>
              <Text style={TYPO.micro}>{e.cat === "questions" ? "Auteur" : "Auteurs, tels que publiés"}</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
                {auteurs.map((a, i) => a.matricule ? (
                  <Pressable key={i} onPress={() => { fermer(); router.push({ pathname: "/senateur", params: { m: a.matricule } }); }} accessibilityRole="link"
                    accessibilityLabel={`Fiche de ${a.nom} dans Repère`}
                    style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", paddingHorizontal: PAS * 3, borderRadius: RAYON.pastille, borderWidth: 1, borderColor: couleurs.trait, ...enfonce(pressed) })}>
                    <Text style={TYPO.lien}>{a.nom}</Text>
                  </Pressable>
                ) : (
                  <View key={i} style={{ minHeight: CIBLE, justifyContent: "center", paddingHorizontal: PAS * 3 }}><Text style={TYPO.note}>{a.nom}</Text></View>
                ))}
              </View>
              {auteurs.some(x => !x.matricule) ? <Text style={TYPO.micro}>Un nom sans lien n'a pas pu être rattaché de façon sûre à un seul sénateur en fonction : il est écrit tel que le Sénat le publie.</Text> : null}
            </View>
          ) : null}
          {e.resume ? (
            <Depli titre="Résumé publié par le Sénat">
              <Text style={TYPO.corps}>{e.resume}</Text>
            </Depli>
          ) : null}
          {enquete ? <Text style={TYPO.note} testID="composition-indisponible">Composition de la commission d'enquête : non disponible dans les données actuelles.</Text> : null}
          {e.cat === "auditions" || e.cat === "commissions" ? (
            <Text style={TYPO.note}>Le compte rendu de cette réunion n'est pas publié en données ouvertes : Repère n'en reprend que le titre et la date. Il se consulte sur le site du Sénat.</Text>
          ) : null}
          {e.url ? (
            <Pressable onPress={() => ouvrirLien(e.url as string)} accessibilityRole="link" accessibilityLabel={`${e.cat === "enquetes" ? "Lire le rapport et ses comptes rendus" : "Voir la page officielle"} sur senat.fr, ouvre un site externe`}
              style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
              <Text style={TYPO.lien}>{e.cat === "enquetes" ? "Lire le rapport et ses comptes rendus sur senat.fr ↗" : "Voir sur senat.fr ↗"}</Text>
            </Pressable>
          ) : null}
          <SourceSenat source={source} testID="source-senat-detail" />
        </ScrollView>
      </View>
    </Modal>
  );
}

/* La photo d'un sénateur (D27) : Wikimedia Commons sous licence libre ; vérifiée comme celles des élus (vignette,
   auteur, licence), sinon les initiales. */
export function usePhotoSenateur(matricule: string | null): PhotoElu | null {
  const [p, setP] = useState<PhotoElu | null>(null);
  useEffect(() => {
    setP(null);
    if (!matricule) return undefined;
    let vivant = true;
    try {
      chargerPhotoSenateur(matricule).then(r => {
        const d = r.donnees as { photo?: PhotoElu; genere_le?: string } | null, x = d?.photo;
        if (vivant && x && /^data:image\//.test(x.data) && x.auteur && x.licence) setP({ ...x, releve: d?.genere_le });
      }).catch(() => {});
    } catch { /* matricule refusé par la fabrique d'adresses : pas de photo */ }
    return () => { vivant = false; };
  }, [matricule]);
  return p;
}
