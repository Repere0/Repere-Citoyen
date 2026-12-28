/* « SITES DE L'ÉTAT (SIG) — LICENCE OUVERTE » (porteur, 22/12/2026) : un bloc à part de la sélection de Repère, replié. Le
 * fichier (data/sites-etat.json) n'est demandé qu'à la première ouverture. Description : celle de la source, mot pour mot.
 * Ordre alphabétique, aucune audience (invariant 3). Liste absente : une phrase vraie et la source (invariant 5). */
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { dateFr } from "@repere/core";
import { chargerSitesEtat } from "../lib/donnees";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { FILET, CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { LienFleche } from "./liens-premium";
import { enfonce } from "./mouvement";
import { niveauTitre } from "./titre";

type Releve = { source: { producteur: string; licence: string; url: string; maj: string }; sites: { site: string; description: string; url: string }[] };
const URL_SOURCE = "https://www.data.gouv.fr/datasets/observatoire-de-lecosysteme-numerique-de-letat-sites-internet";

/* Les préfectures d'Île-de-France, à part (porteur, 23/12/2026) : le libellé « Services Île-de-France » ne couvre qu'elles,
   les autres sites servent toute la France. Paris : la liste du SIG ne décrit aucun site de sa préfecture. */
const PREFECTURES_IDF = ["essonne", "hauts-de-seine", "seine-et-marne", "seine-saint-denis", "val-de-marne", "val-doise", "yvelines"].map(x => `${x}.gouv.fr`);

export function SitesEtat() {
  const [ouvert, setOuvert] = useState(false);
  const [releve, setReleve] = useState<Releve | null>(null);
  const [etat, setEtat] = useState<"attente" | "charge" | "fini">("attente");
  const basculer = () => {
    setOuvert(o => !o);
    if (etat !== "attente") return;
    setEtat("charge");
    chargerSitesEtat().then(r => { setReleve((r.donnees as Releve | null) || null); setEtat("fini"); }).catch(() => setEtat("fini"));
  };
  return (
    <View testID="bloc-sites-etat" style={{ gap: PAS * 2, paddingHorizontal: PAS * 4, paddingVertical: PAS * 2, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: FILET.n2, backgroundColor: couleurs.carte }}>
      <Pressable testID="ouvrir-sites-etat" onPress={basculer} accessibilityRole="button" accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert}
        style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, ...enfonce(pressed) })}>
        <Text style={[TYPO.etiquette, { flex: 1 }]} {...niveauTitre(2)}>Sites de l'État (SIG) — Licence Ouverte</Text>
        <Ionicons name={ouvert ? "chevron-up" : "chevron-down"} size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
      </Pressable>
      {!ouvert ? null : etat !== "fini" ? <Text style={TYPO.note} accessibilityLiveRegion="polite">La liste se charge…</Text> : !releve || !releve.sites?.length ? (
        <>
          <Text style={TYPO.note}>Cette liste n'est pas encore sur cet appareil ; elle reste consultable à la source.</Text>
          <LienFleche texte="Voir la liste sur data.gouv.fr" onPress={() => ouvrirLien(URL_SOURCE)} />
        </>
      ) : (
        <>
          <Text testID="sites-etat-provenance" style={TYPO.note}>{`Source : ${releve.source.producteur} · ${releve.source.licence} · mise à jour le ${dateFr(releve.source.maj)}. Sites retenus par Repère dans cette liste, par ordre alphabétique ; descriptions de la source.`}</Text>
          {([["Services Île-de-France (bêta)", releve.sites.filter(x => PREFECTURES_IDF.includes(x.site))],
            ["Services pour toute la France", releve.sites.filter(x => !PREFECTURES_IDF.includes(x.site))]] as const).filter(([, l]) => l.length).map(([titre, liste]) => (
            <View key={titre} testID="groupe-sites-etat">
              <Text style={[TYPO.etiquette, { marginTop: PAS * 2, marginBottom: PAS * 2 }]} {...niveauTitre(3)}>{titre}</Text>
              {titre.includes("bêta") ? <Text testID="sites-etat-paris" style={[TYPO.note, { marginBottom: PAS * 2 }]}>Les préfectures des départements. Paris n'y est pas : la liste du SIG ne décrit pas le site de sa préfecture.</Text> : null}
              {liste.map(x => (
                <Pressable key={x.site} testID="site-etat" onPress={() => ouvrirLien(x.url)} accessibilityRole="link" accessibilityLabel={`${x.site}. ${x.description}. Ouvre le site officiel`}
                  style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingVertical: PAS * 2, borderTopWidth: 1, borderTopColor: couleurs.trait, ...enfonce(pressed) })}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[TYPO.corps, { fontFamily: POLICE.texteMoyen }]}>{x.site}</Text>
                    <Text style={TYPO.note}>{x.description}</Text>
                  </View>
                  <Ionicons name="open-outline" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
                </Pressable>
              ))}
            </View>
          ))}
        </>
      )}
    </View>
  );
}
