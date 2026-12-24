/* LA SOURCE, COUCHE SECONDAIRE TOUJOURS A PORTEE — spike du 30/09/2026.
 *
 * « Aucun affichage sans source » ne veut pas dire « la source en gros
 * partout ». A l'ecran : un simple « ⓘ Source » a cote de l'information, en
 * petit, sans fond ; « ⓘ Calculé par Repère · source » quand le chiffre
 * est un calcul (invariant 4 : le calcul se voit sans ouvrir la feuille).
 * Un geste ouvre la feuille :
 *   D'ou vient cette information ?  -> le producteur, en clair
 *   Donnees publiees le …           -> la date (ou « relevees le » pour les
 *                                      fichiers de l'Assemblee et du Senat)
 *   Comment Repere l'utilise        -> une phrase ; la methode si c'est un calcul
 *   Voir la donnee originale ↗      -> le lien officiel
 *   Details                         -> la ligne complete du site (licence…),
 *                                      pour qui veut aller jusqu'au bout.
 * Le lecteur d'ecran entend le producteur et la date sans ouvrir la feuille. */
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { useState } from "react";
import { Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ageReleve, CALCUL_REPERE, citation as citationTexte, dateFr, datePublication, ligneSource } from "@repere/core";
import { useCommuneChoisie } from "../lib/useCommune";
import { feuille, couleurs, BOUTON, CIBLE, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { Etiquette } from "./resume";
import Ionicons from "@expo/vector-icons/Ionicons";
import { enfonce } from "./mouvement";
import { niveauTitre } from "./titre";
import { ilYa } from "./fraicheur";
import { ouvrirLien } from "../lib/ouvrir-lien";

export type InfoSource = {
  producteur?: string; licence?: string; maj?: string; mention?: string; url?: string;
  /* date de releve (fichiers de l'Assemblee, du Senat) : ce n'est pas une date de mise a jour */
  releve?: string;
  /* nom court, quand le nom complet ne se resume pas seul */
  court?: string;
  /* present si le chiffre est un calcul de Repere : la methode, en une phrase */
  methode?: string;
  /* comment Repere utilise la donnee, quand ce n'est pas un calcul */
  usage?: string;
  /* texte du lien vers la donnee originale (ex. « Scrutin n° 8430 sur le site de l'Assemblée ») */
  lienTexte?: string;
};

/* « Observatoire des finances et de la gestion publique locales (OFGL) » -> « OFGL » */
export function producteurCourt(p?: string): string {
  const m = /\(([A-ZÉ]{2,8})\)\s*$/.exec(p || "");
  if (m) return m[1];
  const nom = (p || "Source").split(" — ")[0];
  if (nom.length <= 26) return nom;
  return nom.split(/\s+/).filter(w => w.length > 3).map(w => w[0].toUpperCase()).join("");
}

/* « · il y a 147 jours » : l'âge, là où la date s'écrit (invariant 9). */
const ageDit = (s: InfoSource) => { const a = ageReleve(String(s.maj || s.releve || "").slice(0, 10)); return a === null || a < 0 ? "" : `\u00a0· ${ilYa(a)}`; };
const dateDite = (s: InfoSource) =>
  s.maj ? `Données publiées le ${dateFr(s.maj)}` : s.releve ? `Données relevées le ${dateFr(s.releve)}` : null;

/* Sur le papier, la feuille ne s'ouvre pas : la source, sa date et son adresse s'écrivent (lib/impression-web.ts, 24/12/2026). */
const imprimer = (s: InfoSource) => ({ dataSet: { source: `${ligneSource({ ...s, maj: undefined, mention: undefined })}${dateDite(s) ? ` · ${dateDite(s)}` : ""}${s.url ? ` · ${s.url}` : ""}` } } as object);

/* `quoi` : quand une reponse s'appuie sur deux sources (« des comptes », « des élus »). */
/* `court` : sur l'accueil, ou la pastille partage une ligne avec la question suivante ;
   `nom` y remplace « Source » quand une reponse en a deux (« ⓘ Comptes », « ⓘ Élus »). */
/* `citation` (V1.1, mode presse, porteur 28/11/2026) : la phrase affichée et le lien de la page ; la feuille propose alors
   « Copier la citation » (phrase, source, date, lien). */
export type Citation = { phrase: string; lien?: string };
export function PastilleSource({ source, quoi, court, nom, citation }: { source: InfoSource | null | undefined; quoi?: string; court?: boolean; nom?: string; citation?: Citation }) {
  const [ouverte, setOuverte] = useState(false);
  if (!source || !source.producteur) return null;
  const date = dateDite(source);
  /* 22/12/2026 : le mot affiché ouvre le nom lu (WCAG 2.5.3) ; dire « Budget » ou « Source » à voix haute touche la pastille. */
  const libelle = `${source.methode ? (court ? "Calcul Repère" : "Calculé par Repère · source") : (nom || "Source")}${quoi ? " " + quoi : ""}`;
  return (
    <>
      {/* Zone tactile de 48 px, texte discret. */}
      <Pressable
        onPress={() => setOuverte(true)}
        accessibilityRole="button"
        accessibilityLabel={`${libelle} : D'où vient cette information ? ${source.methode ? "Calcul de Repère à partir de données de " : ""}${source.producteur}${date ? ". " + date : ""}`}
        style={({ pressed }) => [s.zone, pressed && enfonce(true)]}
      >
        {/* Invariant 4 : un calcul se dit calcul, a l'oeil aussi, pas seulement
            au lecteur d'ecran ni derriere un geste. */}
        {/* 07/11/2026 : une forme pour toutes les sources, petit texte gris et icône de lien. */}
        <View {...imprimer(source)} style={{ flexDirection: "row", alignItems: "center", gap: PAS }}>
          <Ionicons name="link-outline" size={14} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
          <Text style={s.lien}>{libelle}</Text>
        </View>
      </Pressable>
      <FeuilleSource source={source} visible={ouverte} onFermer={() => setOuverte(false)} citation={citation} />
    </>
  );
}

/* LA SOURCE DANS UNE BULLE (porteur, 23/12/2026 : « zone à faire disparaître, préserver l'info primordiale derrière un bouton ou
   une bulle »). Rien d'écrit à l'écran ; le nom lu dit le producteur, la date et l'âge, et la feuille les écrit. */
export function BulleSource({ source, testID, citation }: { source: InfoSource | null | undefined; testID?: string; citation?: Citation }) {
  const [ouverte, setOuverte] = useState(false);
  if (!source || !source.producteur) return null;
  const date = dateDite(source);
  return (
    <>
      <Pressable testID={testID} onPress={() => setOuverte(true)} accessibilityRole="button"
        accessibilityLabel={`D'où vient cette information ? ${source.producteur}${date ? `. ${date}` : ""}`}
        style={({ pressed }) => [{ minWidth: CIBLE, minHeight: CIBLE, alignItems: "center", justifyContent: "center", marginRight: -PAS * 2 }, pressed && enfonce(true)]}>
        <View {...imprimer(source)}><Ionicons name="information-circle-outline" size={24} color={couleurs.sourd} accessible={false} importantForAccessibility="no" /></View>
      </Pressable>
      <FeuilleSource source={source} visible={ouverte} onFermer={() => setOuverte(false)} citation={citation} />
    </>
  );
}

export function FeuilleSource({ source, visible, onFermer, citation }: { source: InfoSource; visible: boolean; onFermer: () => void; citation?: Citation }) {
  const marges = useSafeAreaInsets();
  const date = dateDite(source);
  /* DEUX DATES, JAMAIS CONFONDUES (30/09/2026) : celle de la source (publiee
     ou relevee) et celle ou Repère a traité les fichiers. */
  const { r } = useCommuneChoisie();
  const traite = r.pret ? datePublication(r.index) : null;
  const detail = ligneSource(source.releve && !source.mention ? { ...source, mention: "relevé le " + dateFr(source.releve) } : source);
  return (
    <Modal aria-label="D'où vient cette information ?" visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onFermer}>
      <ScrollView {...MARQUE_DEFILEMENT} style={{ backgroundColor: couleurs.sol }} contentContainerStyle={[s.feuille, { paddingTop: (Platform.OS === "android" ? marges.top : 0) + PAS * 6, paddingBottom: marges.bottom + PAS * 8 }]}>
        <Etiquette texte="D'où vient cette information ?" />
        <Text style={TYPO.question} {...niveauTitre(1)}>{source.producteur}</Text>
        {date ? <Text style={[TYPO.corps, { fontWeight: "500" }]}>{date}{ageDit(source)}</Text> : null}
        {traite ? <Text style={TYPO.note}>Traitées par Repère le {dateFr(traite)}</Text> : null}

        <View style={s.bloc}>
          <Text style={TYPO.etiquette}>Comment Repère l'utilise</Text>
          {source.methode ? (
            <>
              <Text style={TYPO.corps}>{source.methode}</Text>
              <Text style={[TYPO.note, { fontWeight: "500" }]}>{CALCUL_REPERE}</Text>
            </>
          ) : (
            <Text style={TYPO.corps}>{source.usage || "Repère affiche ce chiffre tel que la source le publie, sans le modifier."}</Text>
          )}
        </View>

        {source.url ? (
          <Pressable onPress={() => ouvrirLien(source.url as string)} accessibilityRole="link"
            accessibilityLabel={`${source.lienTexte || "Voir la donnée originale"}, ouvre un site externe`}
            style={({ pressed }) => [s.bouton, pressed && enfonce(true)]}>
            <Text style={s.boutonTexte}>{source.lienTexte || "Voir la donnée originale"} ↗</Text>
          </Pressable>
        ) : null}

        {citation ? <BoutonCitation citation={citation} source={source} /> : null}

        <View style={{ gap: PAS }}>
          <Text style={TYPO.etiquette}>Détails</Text>
          <Text style={TYPO.micro}>{detail}</Text>
        </View>

        <Pressable onPress={onFermer} accessibilityRole="button" style={({ pressed }) => [s.fermer, pressed && enfonce(true)]}>
          <Text style={[TYPO.corps, { fontWeight: "500" }]}>Fermer</Text>
        </Pressable>
      </ScrollView>
    </Modal>
  );
}

const s = feuille(() => StyleSheet.create({
  zone: { alignSelf: "flex-start", minHeight: CIBLE, justifyContent: "center", paddingRight: PAS * 3 },
  lien: { ...TYPO.micro, fontFamily: POLICE.texteMoyen },
  /* Bench du 08/12/2026 : sur tablette, des lignes de 750 px se lisaient mal ; la feuille garde une colonne de lecture.
     Sur Android, la marge haute laisse la barre d'état libre (le titre passait dessous). */
  feuille: { padding: PAS * 6, gap: PAS * 4, width: "100%", maxWidth: 720, alignSelf: "center" },
  bloc: { gap: PAS * 2, padding: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: couleurs.carte },
  bouton: { minHeight: CIBLE + 4, borderRadius: RAYON.bloc, backgroundColor: BOUTON.fond, alignItems: "center", justifyContent: "center", paddingHorizontal: PAS * 4 },
  /* Bench du 08/12/2026 : le gris de l'échelon commune faisait croire à un bouton désactivé ; il prend le noir des actions. */
  boutonTexte: { color: BOUTON.texte, fontSize: 16, fontWeight: "500", textAlign: "center" },
  fermer: { minHeight: CIBLE, alignItems: "center", justifyContent: "center" },
}));

/* « Copier la citation » : le texte vient de @repere/core (citation), la même forme partout. Web : presse-papiers ; un
   refus du navigateur le dit (jamais un faux « copiée »). Téléphone : la feuille de partage du système (« Copier » y est). */
function BoutonCitation({ citation: c, source }: { citation: Citation; source: InfoSource }) {
  const [etat, setEtat] = useState<"" | "ok" | "echec">("");
  const texte = citationTexte({ phrase: c.phrase, producteur: source.producteur, date: source.maj || source.releve || null, lien: c.lien || null });
  if (!texte) return null;
  const web = Platform.OS === "web";
  const agir = async () => {
    if (!web) { Share.share({ message: texte }).catch(() => {}); return; }
    try { await navigator.clipboard.writeText(texte); setEtat("ok"); } catch { setEtat("echec"); }
  };
  return (
    <View style={{ gap: PAS }}>
      <Pressable onPress={agir} accessibilityRole="button" accessibilityLabel={web ? "Copier la citation" : "Partager la citation"}
        style={({ pressed }) => [s.bouton, { backgroundColor: couleurs.encre }, pressed && enfonce(true)]}>
        <Text style={[s.boutonTexte, { color: couleurs.sol }]}>{web ? "Copier la citation" : "Partager la citation"}</Text>
      </Pressable>
      {etat ? <Text style={TYPO.micro} accessibilityLiveRegion="polite">{etat === "ok" ? "Citation copiée : la phrase, sa source, sa date et le lien." : "Le navigateur a refusé la copie."}</Text> : null}
    </View>
  );
}
