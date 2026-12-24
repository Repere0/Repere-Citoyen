/* TIMELINE — une liste d'étapes datées, de haut en bas (05/11/2026).
 * Point gris neutre (POINT_ETAPE), trait fin, date puis libellé officiel, lien seulement s'il
 * existe. Aucun plafond de taille : le texte suit le Dynamic Type et Confort de lecture.
 * Liste vide : rien n'est rendu (pas de cadre vide, invariant 5). */
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { phasesDuTexte, plageDates } from "@repere/core";
import { CIBLE, couleurs, PAS, POLICE, TYPO } from "../lib/theme";
import { POINT_ETAPE } from "../lib/palette";
import { enfonce } from "./mouvement";
import { ouvrirLien } from "../lib/ouvrir-lien";

export type Etape = { date: string; fin?: string | null; libelle: string; lien: string | null; code?: string };

const quand = (e: Etape): string => plageDates(e.date, e.fin);

export function Timeline({ etapes, etiquette }: { etapes: Etape[]; etiquette?: string }) {
  if (!etapes.length) return null;
  return (
    <View role="group" accessibilityLabel={etiquette}>
      {etapes.map((e, i) => (
        <View key={e.date + e.libelle} style={{ flexDirection: "row", gap: PAS * 3 }}>
          <View style={{ width: 12, alignItems: "center" }} importantForAccessibility="no-hide-descendants">
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: POINT_ETAPE, marginTop: 6 /* alignement optique : centre du point sur la 1re ligne */ }} />
            {i < etapes.length - 1 ? <View style={{ flex: 1, width: 1, backgroundColor: couleurs.trait, marginTop: 4 }} /> : null}
          </View>
          <View role={e.lien ? undefined : "group"} style={{ flex: 1, gap: 2, paddingBottom: PAS * 4 }} accessible={!e.lien}
            accessibilityLabel={e.lien ? undefined : `${quand(e)} : ${e.libelle}`}>
            <Text style={TYPO.donnee}>{quand(e)}</Text>
            <Text style={[TYPO.corps, { color: couleurs.encre }]}>{e.libelle}</Text>
            {e.lien ? (
              <Pressable onPress={() => ouvrirLien(e.lien as string)} accessibilityRole="link"
                accessibilityLabel={`${quand(e)} : ${e.libelle}. Ouvrir le document officiel, site externe`}
                style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: 8, ...enfonce(pressed) })}>
                <Ionicons name="document-text-outline" size={16} color={couleurs.lien} accessible={false} importantForAccessibility="no" />
                <Text style={[TYPO.note, { color: couleurs.lien }]}>Document officiel</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

/* LE PARCOURS D'UN TEXTE EN QUELQUES LIGNES (porteur, 24/12/2026). Mesuré sur son iPhone : 6 étapes sur 18 remplissaient
   l'écran. Une ligne par lecture et par chambre, dans l'ordre du temps ; la toucher montre ses étapes. La dernière étape
   publiée est écrite d'emblée : c'est elle qui répond à « où en est ce texte ». */
type Phase = { titre: string; quand: string; etapes: Etape[] };
export function PhasesTexte({ etapes }: { etapes: Etape[] }) {
  const [ouverte, setOuverte] = useState<string | null>(null);
  if (!etapes.length) return null;
  const phases = phasesDuTexte(etapes) as Phase[];
  const derniere = etapes[etapes.length - 1];
  return (
    <View testID="phases-texte" style={{ gap: PAS * 3 }}>
      <View>
        <Text style={TYPO.note}>{`Dernière étape publiée, ${quand(derniere)}\u00a0:`}</Text>
        <Text testID="derniere-etape" style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.texteGras }]}>{derniere.libelle}</Text>
      </View>
      <View>
        {phases.map(p => {
          const on = ouverte === p.titre, n = `${p.etapes.length}\u00a0étape${p.etapes.length > 1 ? "s" : ""}`;
          return (
            <View key={p.titre} style={{ borderTopWidth: 1, borderTopColor: couleurs.trait }}>
              <Pressable testID="phase" onPress={() => setOuverte(on ? null : p.titre)} accessibilityRole="button" accessibilityState={{ expanded: on }} aria-expanded={on}
                accessibilityLabel={`${p.titre}, ${p.quand}, ${n}`}
                style={({ pressed }) => ({ minHeight: 60, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingVertical: PAS * 2, ...enfonce(pressed) })}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[TYPO.corps, { color: couleurs.encre, fontFamily: POLICE.texteMoyen }]}>{p.titre}</Text>
                  <Text style={TYPO.note}>{`${p.quand} · ${n}`}</Text>
                </View>
                <Ionicons name={on ? "chevron-up" : "chevron-down"} size={20} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
              </Pressable>
              {on ? <View style={{ paddingTop: PAS * 2 }}><Timeline etapes={p.etapes} etiquette={`${p.titre} : ses étapes, de la plus ancienne à la plus récente`} /></View> : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}
