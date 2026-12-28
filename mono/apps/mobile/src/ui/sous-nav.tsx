/* LA SOUS-NAVIGATION D'UNE FICHE D'ÉLU (porteur, 28/12/2026) : Qui, Rôle, Activité, Vérifier. Quatre pilules de 48 px qui restent en haut de l'écran
 * pendant la lecture, et mènent à la section. Téléphone et tablette : sur ordinateur, les sections sont côte à côte (DeuxColonnes).
 * Web seulement pour l'ancrage (position: sticky) ; ailleurs, les pilules restent à leur place dans la page. */
import { createContext, useContext, useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { useBureau } from "../lib/bureau";
import { CIBLE, couleurs, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { defilant } from "./defiler";
import { enfonce, useMouvementReduit } from "./mouvement";

export const SECTIONS_FICHE = [{ cle: "qui", texte: "Qui" }, { cle: "role", texte: "Rôle" }, { cle: "activite", texte: "Activité" }, { cle: "verifier", texte: "Vérifier" }] as const;
export type CleSection = (typeof SECTIONS_FICHE)[number]["cle"];
type Refs = Record<CleSection, RefObject<ComponentRef<typeof View> | null>>;
const Sections = createContext<Refs | null>(null);
/* La place des pilules au-dessus d'une section qu'on vient d'atteindre : la même que la marge de défilement du site (lib/accessibilite-web.ts, scroll-padding). */
const HAUT = CIBLE + PAS * 6;
const COLLE = (Platform.OS === "web" ? { position: "sticky", top: 0, zIndex: 5 } : {}) as object;

export function SectionsFiche({ children }: { children: ReactNode }) {
  const qui = useRef(null), role = useRef(null), activite = useRef(null), verifier = useRef(null);
  const [refs] = useState<Refs>({ qui, role, activite, verifier });
  return <Sections.Provider value={refs}>{children}</Sections.Provider>;
}
/* Une section reçoit le focus par programme, jamais par Tab : le lecteur d'écran repart de là où l'on vient d'aller. */
export function SectionFiche({ cle, children, gap = PAS * 4 }: { cle: CleSection; children: ReactNode; gap?: number }) {
  const refs = useContext(Sections), { texte } = SECTIONS_FICHE.find(s => s.cle === cle)!;
  return (
    <View ref={refs?.[cle]} testID={`section-${cle}`} role="region" aria-label={texte} {...(Platform.OS === "web" ? ({ tabIndex: -1 } as object) : {})}
      style={[{ gap }, (Platform.OS === "web" ? { outlineStyle: "none" } : {}) as object]}>{children}</View>
  );
}

export function SousNav() {
  const refs = useContext(Sections), { bureau } = useBureau(), reduit = useMouvementReduit();
  const [active, setActive] = useState<CleSection>("qui");
  /* Après un toucher, la pilule touchée reste active pendant le défilement ; ensuite, la lecture reprend la main. */
  const jusqua = useRef(0);
  useEffect(() => {
    if (Platform.OS !== "web" || bureau || !refs) return undefined;
    const boite = defilant(refs.qui);
    if (!boite) return undefined;
    const lire = () => {
      if (Date.now() < jusqua.current) return;
      const haut = boite.getBoundingClientRect().top + HAUT + PAS * 2;
      const vues = SECTIONS_FICHE.filter(s => { const n = refs[s.cle].current as unknown as HTMLElement | null; return !!n && n.getBoundingClientRect().top <= haut; });
      const fin = boite.scrollTop > 0 && boite.scrollTop + boite.clientHeight >= boite.scrollHeight - 2;
      setActive(fin ? "verifier" : vues.length ? vues[vues.length - 1].cle : "qui");
    };
    boite.addEventListener("scroll", lire, { passive: true });
    return () => boite.removeEventListener("scroll", lire);
  }, [refs, bureau]);
  if (bureau || !refs) return null;
  const aller = (cle: CleSection) => {
    const n = refs[cle].current as unknown as HTMLElement | null;
    setActive(cle); jusqua.current = Date.now() + (reduit ? 150 : 900);
    if (Platform.OS !== "web" || !n) return;
    n.focus?.({ preventScroll: true });
    if (cle === "qui") defilant(refs.qui)?.scrollTo({ top: 0, behavior: reduit ? "auto" : "smooth" });
    else n.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "start" });
  };
  return (
    <View testID="sous-nav" role="navigation" aria-label="Sections de la fiche" style={[{ flexDirection: "row", gap: PAS * 2, paddingVertical: PAS * 2, backgroundColor: couleurs.sol }, COLLE]}>
      {SECTIONS_FICHE.map(s => {
        const ici = active === s.cle;
        return (
          <Pressable key={s.cle} testID={`pilule-${s.cle}`} accessibilityRole="link" accessibilityLabel={s.texte} onPress={() => aller(s.cle)} {...({ "aria-current": ici ? "true" : undefined } as object)}
            style={({ pressed }) => ({ flexGrow: 1, flexShrink: 1, flexBasis: "auto", minWidth: CIBLE, minHeight: CIBLE, alignItems: "center", justifyContent: "center", paddingHorizontal: PAS, borderRadius: RAYON.pastille,
              borderWidth: 1, borderColor: ici ? couleurs.encre : couleurs.trait, backgroundColor: ici ? couleurs.encre : couleurs.carte, ...enfonce(pressed) })}>
            <Text style={[TYPO.note, { fontFamily: POLICE.titre, color: ici ? couleurs.sol : couleurs.encre }]}>{s.texte}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* Ordinateur : deux colonnes qui remplissent la page (porteur, 28/12/2026 : « moitié vide »). Ailleurs : l'une sous l'autre, comme avant. */
export function DeuxColonnes({ principal, cote, gap = PAS * 4 }: { principal: ReactNode; cote: ReactNode; gap?: number }) {
  const { bureau } = useBureau();
  if (!bureau) return <>{principal}{cote}</>;
  return (
    <View testID="deux-colonnes" style={{ flexDirection: "row", alignItems: "flex-start", gap: PAS * 12 }}>
      <View style={{ flex: 3, minWidth: 0, gap }}>{principal}</View>
      <View style={{ flex: 2, minWidth: 0, gap }}>{cote}</View>
    </View>
  );
}
