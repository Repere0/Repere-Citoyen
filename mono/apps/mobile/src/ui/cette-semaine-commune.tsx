/* LES ACTUALITÉS PUBLIÉES PAR LA MAIRIE (D81, ADR 0007) : son flux RSS officiel, lu automatiquement, trois au plus, étiquetées comme telles. Sans flux
 * pour la commune : rien. L'actualité locale écrite à la main (data/actus-hebdo.json, 30/10/2026) est retirée : aucun fil choisi à la main (porteur, 26/12/2026). */
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ageReleve, dateFr } from "@repere/core";
import { actusFlux, chargerActuellesRss } from "../lib/donnees";
import { Carte } from "../lib/composants";
import { couleurs, CIBLE, PAS, TYPO } from "../lib/theme";
import { ilYa } from "./fraicheur";
import { enfonce } from "./mouvement";
import { ouvrirLien } from "../lib/ouvrir-lien";

type Flux = { communes?: Record<string, { items?: { titre: string; resume?: string; date: string; lien: string }[] }> };
type ActuFluxEntree = { titre: string; resume?: string; date: string; lien: string };

export function aujourdhui(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/* Une actualité d'un flux officiel : son étiquette, sa date, son lien. Aucune autre mise en forme. */
function ActuFlux({ x }: { x: ActuFluxEntree }) {
  return (
    <View style={{ gap: PAS * 2 }}>
      <Text style={[TYPO.corps, { fontWeight: "600" }]}>{x.titre}</Text>
      {x.resume ? <Text style={TYPO.corps}>{x.resume}</Text> : null}
      <Text style={TYPO.micro}>Automatique · flux RSS officiel · publiée le {dateFr(x.date)} · {ilYa(ageReleve(x.date) as number)}</Text>
      <Pressable onPress={() => ouvrirLien(x.lien)} accessibilityRole="link"
        accessibilityLabel="Source : site de la mairie, ouvre un site externe"
        style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start", ...enfonce(pressed) })}>
        <Text style={{ color: couleurs.lien, fontWeight: "500" }}>Source : site de la mairie</Text>
      </Pressable>
    </View>
  );
}

export function CetteSemaineCommune({ insee }: { insee: string }) {
  const [rss, setRss] = useState<Flux | null>(null);
  useEffect(() => {
    let vivant = true;
    chargerActuellesRss().then(r => { if (vivant) setRss(r.donnees ? (r.donnees as Flux) : null); }).catch(() => {});
    return () => { vivant = false; };
  }, []);
  const flux: ActuFluxEntree[] = actusFlux(rss, insee, aujourdhui());
  if (!flux.length) return null;
  return (
    <Carte echelon="ville" titre="Actus publiées par la mairie">
      <View style={{ gap: PAS * 4 }}>{flux.map(x => <ActuFlux key={x.lien} x={x} />)}</View>
    </Carte>
  );
}
