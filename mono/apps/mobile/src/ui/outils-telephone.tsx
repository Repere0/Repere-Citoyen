/* LES OUTILS SUR TÉLÉPHONE (porteur, 23/12/2026 : « élargir, trop de scrolling, pas assez clair, plus pratique »).
 * Mesuré avant à 390 px : 32 grandes cartes les unes sous les autres. Trois entrées (pour tous, professionnels, par profil) ;
 * chaque thème tient sur une ligne qui nomme ses services et s'ouvre sur place ; un service = une ligne, qui ouvre son site.
 * Rien n'est caché sans être nommé : les noms des services se lisent avant même d'ouvrir le thème. */
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { aUneApp, lienApp, type Outil, type Systeme } from "../lib/outils";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { enfonce } from "./mouvement";
import { niveauTitre } from "./titre";

type Icone = keyof typeof Ionicons.glyphMap;
export type Vue = "citoyen" | "pro" | "profil";
const VUES: [Vue, string][] = [["citoyen", "Pour tous"], ["pro", "Professionnels"], ["profil", "Par profil"]];

export function ChoixVue({ vue, choisir }: { vue: Vue; choisir: (v: Vue) => void }) {
  return (
    <View testID="choix-vue" style={{ flexDirection: "row", gap: PAS, padding: PAS, borderRadius: RAYON.pastille, backgroundColor: couleurs.voile }}>
      {VUES.map(([k, t]) => {
        const on = k === vue;
        return (
          <Pressable key={k} testID={`vue-${k}`} onPress={() => choisir(k)} accessibilityRole="button" accessibilityState={{ selected: on }} aria-pressed={on}
            style={({ pressed }) => ({ flexGrow: 1, minHeight: CIBLE, alignItems: "center", justifyContent: "center", paddingHorizontal: PAS * 2, borderRadius: RAYON.pastille,
              backgroundColor: on ? couleurs.encre : "transparent", ...enfonce(pressed) })}>
            <Text style={[TYPO.note, { fontFamily: POLICE.texteMoyen, color: on ? couleurs.sol : couleurs.encre }]}>{t}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* Un service : la ligne entière ouvre le site officiel ; l'application, quand elle existe, est une commande à part. */
export function LigneOutil({ o, systeme, rubrique, premiere }: { o: Outil; systeme: Systeme; rubrique?: boolean; premiere?: boolean }) {
  const app = aUneApp(o) ? lienApp(o, systeme) : null;
  const ou = o.public === "pro" ? `Professionnels · ${o.metier}` : o.categorie;
  return (
    <View testID={`outil-${o.id}`} style={{ flexDirection: "row", alignItems: "center", borderTopWidth: premiere ? 0 : 1, borderTopColor: couleurs.trait }}>
      <Pressable testID={`lien-${o.id}`} onPress={() => ouvrirLien(o.url_web)} accessibilityRole="link"
        accessibilityLabel={`${o.nom}, ${ou}. ${o.description_simple} Site officiel, ouvre un site externe`}
        style={({ pressed }) => ({ flex: 1, minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, paddingVertical: PAS * 2, ...enfonce(pressed) })}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras, color: couleurs.encre }]}>{o.nom}</Text>
          <Text style={TYPO.note}>{o.description_simple}</Text>
          {rubrique ? <Text style={TYPO.micro}>{ou}</Text> : null}
        </View>
        <Ionicons name="open-outline" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
      </Pressable>
      {app ? (
        <Pressable testID={`app-${o.id}`} onPress={() => ouvrirLien(app.url)} accessibilityRole="link" accessibilityLabel={`Télécharger l'app ${o.nom_app || o.nom}, ouvre ${app.vers}`}
          style={({ pressed }) => ({ minWidth: CIBLE, minHeight: CIBLE, marginLeft: PAS * 2, paddingHorizontal: PAS * 2, alignItems: "center", justifyContent: "center", borderRadius: RAYON.bloc, backgroundColor: couleurs.voile, ...enfonce(pressed) })}>
          <Ionicons name="phone-portrait-outline" size={16} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
          <Text style={[TYPO.micro, { color: couleurs.encre }]}>L'app</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/* Un thème, replié : son nom et celui de chacun de ses services. Un seul ouvert à la fois. */
export function ThemesOutils({ groupes, systeme, icone, teinte }: { groupes: { categorie: string; outils: Outil[] }[]; systeme: Systeme; icone: (c: string) => Icone; teinte: (c: string) => string | null }) {
  const [ouvert, setOuvert] = useState<string | null>(null);
  return (
    <View testID="grille-themes" style={{ borderRadius: RAYON.carte, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.trait, paddingHorizontal: PAS * 4 }}>
      {groupes.map((g, i) => {
        const on = ouvert === g.categorie;
        const noms = g.outils.map(o => o.nom).join(", ");
        return (
          <View key={g.categorie} testID={`section-${g.categorie}`} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: couleurs.trait }}>
            <View {...niveauTitre(2)}>
              <Pressable testID={`theme-${g.categorie}`} onPress={() => setOuvert(on ? null : g.categorie)} accessibilityRole="button" accessibilityState={{ expanded: on }} aria-expanded={on}
                accessibilityLabel={`${g.categorie} : ${noms}`}
                style={({ pressed }) => ({ minHeight: 64, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingVertical: PAS * 3, ...enfonce(pressed) })}>
                <View testID="pastille-theme" style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: teinte(g.categorie) || couleurs.voile }}>
                  <Ionicons name={icone(g.categorie)} size={20} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[TYPO.corps, { fontFamily: POLICE.titre, color: couleurs.encre }]}>{g.categorie}</Text>
                  {on ? null : <Text style={TYPO.note}>{noms}</Text>}
                </View>
                <Ionicons name={on ? "chevron-up" : "chevron-down"} size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
              </Pressable>
            </View>
            {on ? <View style={{ paddingBottom: PAS * 2 }}>{g.outils.map((o, k) => <LigneOutil key={o.id} o={o} systeme={systeme} premiere={!k} />)}</View> : null}
          </View>
        );
      })}
    </View>
  );
}

/* Des résultats (recherche ou profil) : une seule liste, la rubrique écrite sur chaque ligne. */
export function ResultatsOutils({ outils, systeme, vide }: { outils: Outil[]; systeme: Systeme; vide: ReactNode }) {
  if (!outils.length) return <>{vide}</>;
  return (
    <View testID="resultats-outils" style={{ gap: PAS * 2 }}>
      <Text style={TYPO.note} accessibilityLiveRegion="polite">{outils.length > 1 ? `${outils.length} services` : "1 service"}</Text>
      <View style={{ borderRadius: RAYON.carte, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.trait, paddingHorizontal: PAS * 4 }}>
        {outils.map((o, i) => <LigneOutil key={o.id} o={o} systeme={systeme} rubrique premiere={!i} />)}
      </View>
    </View>
  );
}
