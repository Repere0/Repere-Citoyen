/* L'ÉTAT DE CHAQUE FAMILLE DE DONNÉES (porteur, 24/12/2026, P0) : à temps, dégradée, ou en retard ; dates, licence, volume.
 * Le statut est REFAIT ici avec la date du jour (statutFamille) : un tableau gardé hors ligne ne se dit pas à jour
 * (invariant 9). Le mot est toujours écrit ; aucune couleur ne le porte. */
import { accorder, compte } from "../lib/pluriel";
import { Volet } from "./volet";
import { useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { LIBELLE_STATUT, dateFr, jourParis, statutFamille } from "@repere/core";
import { chargerEtatDonnees } from "../lib/donnees";
import { Carte, LienSortant } from "../lib/composants";
import { CIBLE, PAS, POLICE, TYPO, couleurs } from "../lib/theme";
import { router } from "expo-router";
import { LienFleche } from "./liens-premium";
import { enfonce } from "./mouvement";

type Famille = { cle: string; nom: string; producteur: string | null; licence: string | null; url: string | null; source: string | null; releve: string | null; delai: number; volume: { fichiers: number; octets: number }; anomalie?: string | null };
type Etat = { genere_le: string; familles: Famille[] };
type Statut = keyof typeof LIBELLE_STATUT;
const taille = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")} Mo` : `${Math.max(1, Math.round(n / 1e3))} Ko`);

export function EtatDonnees() {
  const [etat, setEtat] = useState<Etat | null>(null);
  const [charge, setCharge] = useState(false);
  const [toutes, setToutes] = useState(false);
  useEffect(() => {
    let vivant = true;
    chargerEtatDonnees().then(r => { if (vivant) { const e = r.donnees as Etat | null; setEtat(e && Array.isArray(e.familles) ? e : null); setCharge(true); } }, () => { if (vivant) setCharge(true); });
    return () => { vivant = false; };
  }, []);
  const lignes = useMemo(() => (etat?.familles || []).map(f => ({ ...f, ...(statutFamille(f, jourParis(new Date())) as { statut: Statut; raisons: string[] }) })), [etat]);
  if (!charge) return null;
  if (!etat) return <Carte titre="L'état de chaque donnée"><Text testID="etat-donnees-absent" style={TYPO.note}>Le tableau n'est pas arrivé sur cet appareil. Chaque source garde sa date, écrite plus haut.</Text></Carte>;
  const ecarts = lignes.filter(l => l.statut !== "ok"), visibles = toutes ? lignes : lignes.filter(l => l.statut !== "ok" || l.anomalie);
  return (
    <Volet carte titre="L'état de chaque donnée" sous={`${compte(lignes.length - ecarts.length, "famille", "familles")} sur ${lignes.length} ${accorder(lignes.length - ecarts.length, "relevée", "relevées")} à temps`}>
      <Text testID="etat-donnees-resume" style={TYPO.corps}>{`${compte(lignes.length - ecarts.length, "famille", "familles")} de données sur ${lignes.length} ${accorder(lignes.length - ecarts.length, "a été relevée", "ont été relevées")} à temps.`}{ecarts.length ? " Les autres sont écrites ici, avec la raison." : ""}</Text>
      <Text style={TYPO.note}>Tableau publié le {dateFr(etat.genere_le)}, état calculé par Repère à la date d'aujourd'hui. « Relevée à temps » dit quand Repère a lu la source, pas que la donnée est complète.</Text>
      {visibles.map(l => (
        <View key={l.cle} testID="etat-famille" style={{ gap: PAS, paddingTop: PAS * 3, marginTop: PAS * 2, borderTopWidth: 1, borderTopColor: couleurs.trait }}>
          <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras }]}>{l.nom}</Text>
          {l.anomalie ? <Text testID="etat-anomalie" style={[TYPO.note, { alignSelf: "flex-start", borderWidth: 1, borderColor: couleurs.encre, borderRadius: PAS * 2, paddingHorizontal: PAS * 2 }]}>Anomalie</Text> : null}
          <Text style={TYPO.note}>{LIBELLE_STATUT[l.statut]}{l.raisons.length ? ` : ${l.raisons.join(" ; ")}` : ""}.{l.anomalie ? ` Anomalie : ${l.anomalie}.` : ""}</Text>
          <Text style={TYPO.note}>{l.releve ? `Relevée le ${dateFr(l.releve)}` : "Date du relevé inconnue"}, délai de {l.delai} jours. {l.source ? `Édition de la source : ${dateFr(l.source)}.` : "La source ne publie pas de date d'édition que Repère lise."}</Text>
          <Text style={TYPO.note}>{l.producteur || "Producteur non écrit"} · licence : {l.licence || "non écrite"}{l.volume.fichiers ? ` · ${l.volume.fichiers.toLocaleString("fr-FR")} fichier${l.volume.fichiers > 1 ? "s" : ""}, ${taille(l.volume.octets)}` : ""}</Text>
          {l.url && /^https:\/\//.test(l.url) ? <LienSortant url={l.url} texte="Voir la source" etiquette={`Voir la source : ${l.nom}`} /> : null}
        </View>
      ))}
      <LienFleche role="link" texte="Voir ce que Repère a pour chaque commune" onPress={() => router.push("/donnees-etat")} />
      <Pressable testID="etat-donnees-toutes" onPress={() => setToutes(v => !v)} accessibilityRole="button" accessibilityState={{ expanded: toutes }} aria-expanded={toutes}
        style={({ pressed }) => [{ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start" }, pressed && enfonce(true)]}>
        <Text style={TYPO.lien}>{toutes ? "Replier la liste" : `Voir les ${lignes.length} familles`}</Text>
      </Pressable>
    </Volet>
  );
}
