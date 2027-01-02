/* LE PARCOURS EN SIX ÉTAPES (porteur, 02/01/2027, ADR 0050). Un point de départ au choix, une étape ouverte à la fois. Au téléphone, la liste
 * des six tient lieu de page tant que rien n'est ouvert, puis se replie sous l'étape ; sur ordinateur, elle reste à côté.
 * Rien n'est écrit avant que le lecteur choisisse son point de départ. « Vue » est un repère de lecture : ni note, ni pourcentage, ni félicitations. */
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { CIBLE, ACCENTS, couleurs, FILET, PAS, POLICE, RAYON, surface, TYPO } from "../lib/theme";
import { useBureau } from "../lib/bureau";
import { useProfil } from "../lib/profil";
import { ENTREES, etapeEnCours, ordreDe } from "../lib/parcours-2027";
import { enfonce } from "./mouvement";
import { GroupeLiens, LienFleche } from "./liens-premium";
import { niveauTitre } from "./titre";
import { Volet } from "./volet";

export type EtapeParcours = { cle: string; titre: string };

export function useParcours() {
  const { profil, modifier } = useProfil(), { bureau } = useBureau(), p = profil?.progression2027 ?? null;
  const [touchee, setTouchee] = useState<string | null>(null);
  const ordre = ordreDe(p), cle = touchee ?? etapeEnCours(p) ?? ordre[0], i = ordre.indexOf(cle), finies = !!p && !etapeEnCours(p);
  return { p, ordre, cle, i, finies, ouverte: bureau || !!p || !!touchee, ouvrir: setTouchee,
    choisir: (entree: string) => { modifier({ progression2027: { entree, vues: p?.vues ?? [] } }); setTouchee(null); },
    /* Sans point de départ choisi, avancer ne garde rien. */
    suivante: () => { if (p) modifier({ progression2027: { entree: p.entree, vues: [...p.vues, cle] } }); if (i < ordre.length - 1) setTouchee(ordre[i + 1]); },
  };
}
type Parcours = ReturnType<typeof useParcours>;

function Depart({ parcours: { p, ouverte, choisir } }: { parcours: Parcours }) {
  const { bureau } = useBureau(), [changer, setChanger] = useState(false), actuelle = ENTREES.find(e => e.cle === p?.entree);
  if (actuelle && !changer) return <LienFleche inline role="button" testID="changer-depart" texte={`Point de départ : ${actuelle.texte}`} etiquette={`Point de départ : ${actuelle.texte}. Changer`} onPress={() => setChanger(true)} />;
  /* Au téléphone, une étape ouverte sans point de départ : la question se fait courte. */
  if (!p && ouverte && !bureau && !changer) return <LienFleche inline role="button" testID="changer-depart" texte="Choisir un point de départ" onPress={() => setChanger(true)} />;
  return (
    <View style={{ gap: PAS * 2 }} testID="parcours-depart">
      <Text style={TYPO.section} {...niveauTitre(2)}>Par où commencer ?</Text>
      <GroupeLiens>
        {ENTREES.map(e => <LienFleche key={e.cle} role="button" testID={`entree-${e.cle}`} texte={e.texte} onPress={() => { choisir(e.cle); setChanger(false); }} />)}
      </GroupeLiens>
      <Text style={TYPO.note}>Votre choix change l'ordre des étapes, pas leur contenu. Il reste sur cet appareil et s'efface dans Réglages.</Text>
    </View>
  );
}

/* La liste des six étapes : chacune s'ouvre, dans n'importe quel ordre. */
export function ListeEtapes(props: { parcours: Parcours; etapes: EtapeParcours[] }) {
  const { bureau } = useBureau();
  /* `key` : une étape choisie referme la liste. */
  return bureau || !props.parcours.ouverte ? <Lignes {...props} /> : <Volet key={props.parcours.cle} testID="parcours-liste" titre="Les six étapes"><Lignes {...props} /></Volet>;
}
function Lignes({ parcours: { p, ordre, cle, ouverte, ouvrir }, etapes }: { parcours: Parcours; etapes: EtapeParcours[] }) {
  return (
    <View role="group" accessibilityLabel="Les six étapes" style={{ ...surface(2), borderRadius: RAYON.bloc, overflow: "hidden" }}>
      {ordre.map((c, k) => {
        const ici = ouverte && c === cle, vue = !!p?.vues.includes(c), titre = etapes.find(e => e.cle === c)?.titre ?? "", etat = ici ? "Ouverte" : vue ? "Vue" : "";
        return (
          <Pressable key={c} testID={`etape-ligne-${c}`} onPress={() => ouvrir(c)} accessibilityRole="button" aria-current={ici ? "step" : undefined} accessibilityLabel={`${k + 1}. ${titre}${etat ? ` ${etat}` : ""}`}
            style={({ pressed }) => ({ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingVertical: PAS * 2, paddingHorizontal: PAS * 4, borderTopWidth: k ? 1 : 0, borderTopColor: FILET.n2, ...enfonce(pressed) })}>
            <Text style={[TYPO.corps, { flex: 1, minWidth: 0, color: couleurs.encre, fontFamily: ici ? POLICE.texteGras : POLICE.texteMoyen }]}>{`${k + 1}. ${titre}`}</Text>
            {etat ? <Text style={TYPO.note}>{etat}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function EtapeOuverte({ parcours, etapes, children }: { parcours: Parcours; etapes: EtapeParcours[]; children: ReactNode }) {
  const { cle, i, ordre, p, finies, ouverte, suivante, ouvrir } = parcours, titre = useRef<ComponentRef<typeof Text>>(null), avant = useRef(ouverte ? cle : "");
  /* Après un toucher, le clavier et le lecteur d'écran repartent du titre de l'étape ; rien à l'ouverture de la page. */
  useEffect(() => {
    const la = ouverte ? cle : "";
    if (avant.current === la) return;
    avant.current = la;
    if (Platform.OS === "web") (titre.current as unknown as HTMLElement | null)?.focus();
  }, [cle, ouverte]);
  const derniere = i === ordre.length - 1;
  return (
    <View testID="parcours-2027" style={{ gap: PAS * 6 }}>
      <Depart parcours={parcours} />
      {finies ? <Text testID="parcours-fini" accessibilityLiveRegion="polite" style={TYPO.corps}>Vous avez vu les six étapes de ce parcours. Elles restent ouvertes.</Text> : null}
      {ouverte ? <View style={{ gap: PAS * 3 }}>
        <View style={{ gap: PAS }}>
          <Text testID="etape-rang" style={TYPO.note}>{`Étape ${i + 1} sur ${ordre.length}`}</Text>
          <Text ref={titre} testID="etape-titre" style={TYPO.section} {...niveauTitre(2)} {...(Platform.OS === "web" ? ({ tabIndex: -1 } as object) : {})}>{etapes.find(e => e.cle === cle)?.titre}</Text>
        </View>
        {children}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
          {i ? (
            <Pressable testID="etape-precedente" onPress={() => ouvrir(ordre[i - 1])} accessibilityRole="button" style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", paddingHorizontal: PAS * 4, ...enfonce(pressed) })}>
              <Text style={[TYPO.corps, { color: couleurs.lien, fontFamily: POLICE.texteMoyen }]}>Étape précédente</Text>
            </Pressable>
          ) : null}
          {derniere && (finies || !p) ? null : (
            <Pressable testID="etape-suivante" onPress={suivante} accessibilityRole="button" style={({ pressed }) => ({ minHeight: CIBLE, justifyContent: "center", paddingHorizontal: PAS * 6, borderRadius: RAYON.pastille, backgroundColor: ACCENTS.autorite, ...enfonce(pressed) })}>
              <Text style={[TYPO.corps, { color: ACCENTS.surAutorite, fontFamily: POLICE.texteGras }]}>{derniere ? "J'ai lu cette étape" : "Étape suivante"}</Text>
            </Pressable>
          )}
        </View>
      </View> : null}
    </View>
  );
}
