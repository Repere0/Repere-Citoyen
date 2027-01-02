/* « AVANT DE COMMENCER » (porteur, 02/01/2027) : les engagements de Repère en quatre temps, proposés au nouveau visiteur par un lien de l'accueil.
 * Jamais posée devant l'accueil et rien n'est gardé (ADR 0042, invariant 2). Téléphone : quatre étapes ; ordinateur : une page.
 * La promesse est écrite ici ; les cartes viennent de lib/textes-publics.json, les mêmes que le Manifeste, Nos refus et Neutralité 2027. */
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { router, Stack } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBienvenue } from "../lib/bienvenue";
import { useBureau } from "../lib/bureau";
import { useProfil } from "../lib/profil";
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { textePublic, type CarteTexte } from "../lib/textes-publics";
import { ACCENTS, CIBLE, couleurs, FILET, PAS, POLICE, RAYON, TYPO } from "../lib/theme";
import { useTheme } from "../lib/themeChoix";
import { FonduOnglet } from "./entree";
import { LienFleche } from "./liens-premium";
import { enfonce } from "./mouvement";
import { insecable, Page } from "./page";
import { niveauTitre } from "./titre";

const PROMESSE = "Repère est gratuit, neutre, sans compte, sans traceur, sans publicité.";
/* Les refus et les règles montrés ici, par leur titre ; les autres sont sur leur page. tests/avant-de-commencer-web.mjs les compte. */
const REFUS = ["Ni rang, ni points", "Aucun conseil de vote", "Jamais le patrimoine d'un élu", "Ni compte, ni traceur, ni pub", "Rien pour vous faire revenir", "Rien à vendre aux collectivités"];
const REGLES = ["Pas de comparateur", "Pas de test de proximité", "Pas de recueil d'opinions", "Pas de partenariat payé"];
const choisir = (cartes: CarteTexte[] | undefined, titres: string[]) => titres.flatMap(t => cartes?.filter(c => c.titre === t) ?? []);
const typo = (t: string) => insecable(t).replace(/« /g, "«\u00a0").replace(/ »/g, "\u00a0»");

const NEUTRALITE = textePublic("neutralite-2027");
type Partie = { titre: string; phrase?: string; cartes: CarteTexte[]; lien: { texte: string; ouvrir: () => void } };
const PARTIES: Partie[] = [
  { titre: "Ce que nous faisons", cartes: textePublic("manifeste").sections[0].cartes ?? [], lien: { texte: "Lire le manifeste", ouvrir: () => router.push("/manifeste") } },
  { titre: "Ce que nous ne ferons jamais", cartes: choisir(textePublic("charte-de-refus").sections[0].cartes, REFUS), lien: { texte: "Lire nos treize refus", ouvrir: () => router.push("/charte-de-refus") } },
  { titre: "Ce que nous garantissons pour 2027", phrase: NEUTRALITE.phrase, cartes: choisir(NEUTRALITE.sections[1].cartes, REGLES), lien: { texte: "Lire l'engagement 2027", ouvrir: () => router.push("/neutralite-2027") } },
];
const N = PARTIES.length + 1;
/* L'accueil déjà dans la pile est retrouvé, pas empilé une seconde fois. */
const entrer = () => router.dismissTo("/");

function Cartes({ p, resume }: { p: Partie; resume: boolean }) {
  return (
    <>
      {p.phrase ? <Text style={[TYPO.corps, { color: couleurs.sourd }]}>{typo(p.phrase)}</Text> : null}
      <View role="list">
        {p.cartes.map((c, i) => (
          <View key={c.titre} role="listitem" style={{ gap: 2, paddingVertical: PAS * 2, borderTopWidth: i ? 1 : 0, borderTopColor: FILET.n2 }}>
            <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras, color: couleurs.encre }]}>{typo(c.titre)}</Text>
            {resume ? <Text style={TYPO.note}>{typo(c.resume)}</Text> : null}
          </View>
        ))}
      </View>
      <LienFleche inline texte={p.lien.texte} onPress={p.lien.ouvrir} />
    </>
  );
}

function Plein({ texte, onPress, testID }: { texte: string; onPress: () => void; testID: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" testID={testID}
      style={({ pressed }) => ({ minHeight: CIBLE, flexGrow: 1, paddingHorizontal: PAS * 6, borderRadius: RAYON.pastille, alignItems: "center", justifyContent: "center", backgroundColor: ACCENTS.autorite, ...enfonce(pressed) })}>
      <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras, color: ACCENTS.surAutorite, textAlign: "center" }]}>{texte}</Text>
    </Pressable>
  );
}
function Discret({ texte, onPress, testID }: { texte: string; onPress: () => void; testID: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" testID={testID}
      style={({ pressed }) => ({ minHeight: CIBLE, minWidth: CIBLE, paddingHorizontal: PAS * 2, alignItems: "center", justifyContent: "center", ...enfonce(pressed) })}>
      <Text style={[TYPO.corps, { fontFamily: POLICE.texteMoyen, color: couleurs.lien }]}>{texte}</Text>
    </Pressable>
  );
}

function EnEtapes({ i, setI, prenom }: { i: number; setI: (n: number) => void; prenom: ReactNode }) {
  const marges = useSafeAreaInsets();
  const titre = useRef<ComponentRef<typeof Text>>(null), defile = useRef<ComponentRef<typeof ScrollView>>(null), bouge = useRef(false);
  /* Au changement d'étape, le focus (web) repart du titre et l'étape est annoncée ; rien à l'ouverture. */
  useEffect(() => {
    if (!bouge.current) return;
    defile.current?.scrollTo({ y: 0, animated: false });
    if (Platform.OS === "web") (titre.current as unknown as HTMLElement | null)?.focus({ preventScroll: true });
  }, [i]);
  const aller = (n: number) => { bouge.current = true; setI(n); };
  const p = i ? PARTIES[i - 1] : null;
  return (
    <View testID="avant-de-commencer" role="main" style={{ flex: 1, backgroundColor: couleurs.sol }}>
      <ScrollView {...MARQUE_DEFILEMENT} ref={defile} style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, width: "100%", maxWidth: 560, alignSelf: "center", justifyContent: p ? "flex-start" : "center", padding: PAS * 4 }}>
        {/* Hors du fondu : une zone annoncée doit rester la même d'une étape à l'autre. */}
        <Text style={[TYPO.note, { marginBottom: PAS * 3 }]} accessibilityLiveRegion="polite">{`Étape ${i + 1} sur ${N}`}</Text>
        <FonduOnglet cle={String(i)} style={{ gap: PAS * 3 }}>
          <Text ref={titre} style={TYPO.affiche} {...niveauTitre(1)} {...(Platform.OS === "web" ? ({ tabIndex: -1 } as object) : {})}>{p ? p.titre : typo(PROMESSE)}</Text>
          {p ? <Cartes p={p} resume={i > 1} /> : null}
          {i === N - 1 ? prenom : null}
        </FonduOnglet>
      </ScrollView>
      <View style={{ width: "100%", maxWidth: 560, alignSelf: "center", flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: PAS * 2, paddingHorizontal: PAS * 4, paddingTop: PAS * 2, paddingBottom: marges.bottom + PAS * 3 }}>
        {i < N - 1 ? <Discret texte="Passer" onPress={entrer} testID="avant-passer" /> : null}
        {i ? <Discret texte="Précédent" onPress={() => aller(i - 1)} testID="avant-precedent" /> : null}
        {i < N - 1 ? <Plein texte="Suivant" onPress={() => aller(i + 1)} testID="avant-suite" /> : <Plein texte="Compris, entrer" onPress={entrer} testID="avant-suite" />}
      </View>
    </View>
  );
}

export function AvantDeCommencer() {
  useTheme();
  const { bureau } = useBureau(), { ouvrir } = useBienvenue(), { absent } = useProfil();
  /* Gardée ici : une tablette qu'on tourne passe d'une mise en page à l'autre. */
  const [etape, setEtape] = useState(0);
  /* Le prénom reste à la demande (ADR 0042) : la même question que dans Réglages, posée sur l'accueil. Une fois répondue, elle ne s'ouvre plus. */
  const prenom = !absent ? null : <Discret texte="Choisir un prénom (facultatif)" onPress={() => { entrer(); ouvrir(); }} testID="avant-prenom" />;
  const entete = <Stack.Screen options={{ title: "Avant de commencer" }} />;
  if (!bureau) return <>{entete}<EnEtapes i={etape} setI={setEtape} prenom={prenom ? <View style={{ alignItems: "flex-start" }}>{prenom}</View> : null} /></>;
  return (
    <Page sansDate colonnes={false}>
      {entete}
      <View testID="avant-de-commencer" style={{ maxWidth: 1040, width: "100%", gap: PAS * 8 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: PAS * 6 }}>
          <View style={{ flex: 1, gap: PAS * 2 }}>
            <Text style={TYPO.note}>Avant de commencer</Text>
            <Text style={[TYPO.affiche, { maxWidth: 720 }]} {...niveauTitre(1)}>{typo(PROMESSE)}</Text>
          </View>
          <Discret texte="Passer" onPress={entrer} testID="avant-passer" />
        </View>
        <View style={{ flexDirection: "row", gap: PAS * 8 }}>
          {PARTIES.map((p, i) => (
            <View key={p.titre} style={{ flex: 1, gap: PAS * 3 }}>
              <Text style={[TYPO.section, { fontFamily: POLICE.texteGras }]} {...niveauTitre(2)}>{p.titre}</Text>
              <Cartes p={p} resume={i > 0} />
            </View>
          ))}
        </View>
        <View style={{ flexDirection: "row", gap: PAS * 4 }}>
          <View><Plein texte="Compris, entrer" onPress={entrer} testID="avant-suite" /></View>
          {prenom}
        </View>
      </View>
    </Page>
  );
}
