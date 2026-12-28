/* LA LIGNE HATVP (porteur, 28/12/2026, ADR 0047) : un lien vers la page officielle, le même pour tous les élus. Jamais le contenu d'une déclaration, ni son
 * type, ni son statut (invariant 8). « Non trouvé dans la liste » n'est jamais « non déclaré » : la liste et le rapprochement ont leurs limites. */
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { dateFr } from "@repere/core";
import { chargerHatvp } from "../lib/donnees";
import { adresseHatvpDe, etatHatvp, RECHERCHE_HATVP, type FichierHatvp, type MandatHatvp } from "../lib/hatvp";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { CIBLE, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";

const NOM = "Haute Autorité pour la transparence de la vie publique";

export function LigneHatvp({ mandat, id }: { mandat: MandatHatvp | null; id?: string | null }) {
  const [f, setF] = useState<FichierHatvp | null | undefined>(mandat ? undefined : null);
  useEffect(() => {
    if (!mandat) return;
    let vivant = true;
    chargerHatvp().then(r => { if (vivant) setF((r.donnees as FichierHatvp | null) || null); }, () => { if (vivant) setF(null); });
    return () => { vivant = false; };
  }, [mandat]);
  if (f === undefined) return null;
  const e = etatHatvp(f, mandat, id);
  const texte = e.etat === "page" ? "Sa page sur hatvp.fr" : "Chercher sur hatvp.fr";
  return (
    <View testID="ligne-hatvp">
      <Pressable onPress={() => ouvrirLien(e.etat === "page" ? adresseHatvpDe(e.page) : RECHERCHE_HATVP)} accessibilityRole="link" accessibilityLabel={`${texte}, ${NOM}, ouvre un site externe`}
        testID="lien-hatvp" style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", ...enfonce(pressed) })}>
        <Text style={TYPO.corps}>{texte} ↗</Text>
      </Pressable>
      {e.etat === "absent" ? <Text style={TYPO.note}>Non trouvé dans la liste, ce qui ne prouve rien.</Text>
        : e.etat === "indisponible" ? <Text style={TYPO.note}>Adresse exacte indisponible pour cette fiche.</Text>
        : e.etat === "autre" ? <Text style={TYPO.note}>Repère donne l'adresse exacte pour les députés et les sénateurs seulement. Toutes les fonctions ne sont pas concernées par ces déclarations.</Text> : null}
      <Text style={TYPO.micro}>{f && e.etat !== "indisponible" ? `Source : ${f.source.producteur} — ${f.source.licence} — liste du ${dateFr(f.source.maj)}. ` : `${NOM}. `}{e.etat === "page" ? "Repère n'affiche jamais le contenu d'une déclaration." : ""}</Text>
    </View>
  );
}
