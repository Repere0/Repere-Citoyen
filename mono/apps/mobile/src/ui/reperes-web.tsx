/* REPÈRES DE PAGE ET LIEN D'ÉVITEMENT, SUR LE WEB (01/12/2026, méga-bench UX v2, UX-21 ; WCAG 1.3.1 et 2.4.1).
 * Avant : aucun `main`, aucun `nav`, aucun lien d'évitement ; au clavier, il fallait traverser l'en-tête à chaque écran.
 * - `main` : posé par les écrans (ui/page.tsx et les écrans qui défilent seuls), avec role="main" ;
 * - `navigation` : la barre d'onglets (tablist) est entourée d'un repère « Rubriques » ; le composant vient d'expo-router,
 *   qui n'expose pas son conteneur : le rôle est posé sur son parent, sur le web seulement ;
 * - « Aller au contenu » : premier élément atteint par Tab, invisible jusqu'au focus ; il porte le focus au `main` visible.
 * Sur iOS et Android, rien ne change : VoiceOver et TalkBack ont leurs propres gestes. Non vérifié sous VoiceOver réel. */
import { useEffect, useState } from "react";
import { Platform, Pressable, Text } from "react-native";
import { couleurs, PAS, POLICE, RAYON } from "../lib/theme";
import { enfonce } from "./mouvement";

/* Le `main` affiché : plusieurs écrans restent montés dans la pile, un seul est visible. */
function mainVisible(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const tous = [...document.querySelectorAll<HTMLElement>('[role="main"]')];
  /* Les onglets inactifs restent montés, mais sous aria-hidden : ce ne sont pas eux. */
  return tous.find(e => e.offsetParent !== null && !e.closest('[aria-hidden="true"]')) || null;
}

export function LienEvitement() {
  const [vu, setVu] = useState(false);
  if (Platform.OS !== "web") return null;
  return (
    /* Un bouton : sur le web, Entrée active un bouton ; un « lien » sans adresse ne réagissait pas au clavier (mesuré). */
    <Pressable testID="lien-evitement" accessibilityRole="button" accessibilityLabel="Aller au contenu"
      onFocus={() => setVu(true)} onBlur={() => setVu(false)}
      onPress={() => { const m = mainVisible(); if (m) { if (!m.hasAttribute("tabindex")) m.setAttribute("tabindex", "-1"); m.focus(); } }}
      style={({ pressed }) => ({ ...enfonce(pressed), position: "absolute", top: PAS * 2, left: PAS * 2, zIndex: 100, opacity: vu ? 1 : 0, minHeight: 44, justifyContent: "center",
        paddingHorizontal: PAS * 4, borderRadius: RAYON.pastille, backgroundColor: couleurs.encre, ...(vu ? {} : { pointerEvents: "none" as const }) })}>
      <Text style={{ color: couleurs.sol, fontFamily: POLICE.texteMoyen, fontSize: 16 }}>Aller au contenu</Text>
    </Pressable>
  );
}

/* Le repère de navigation autour de la barre d'onglets (web). La barre peut se redessiner : on repose le rôle quand le
   DOM change, sans boucle (on ne touche qu'aux parents qui ne l'ont pas encore). */
export function useNavigationOnglets() {
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const poser = () => {
      /* Seulement la barre des rubriques : d'autres écrans ont leurs propres onglets (vues du budget, filtres des élus). */
      for (const t of document.querySelectorAll<HTMLElement>('[role="tablist"]')) {
        if (!/Aujourd'hui/.test(t.textContent || "") || !/Démarches/.test(t.textContent || "")) continue;
        const p = t.parentElement;
        if (p && !p.hasAttribute("role") && !t.closest('[role="navigation"]')) { p.setAttribute("role", "navigation"); p.setAttribute("aria-label", "Rubriques"); }
      }
    };
    poser();
    const obs = new MutationObserver(poser);
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, []);
}
