/* LES ALERTES LOCALES SUR L'ACCUEIL (Step Up, ADR 0013, 25/11/2026).
 * Aucune notification poussée, aucun serveur : à l'ouverture, on compare les fichiers publics déjà publiés
 * aux sujets choisis (core/alertes.js). Une seule demande, douce et refusable, tant que `alertes` vaut null ;
 * « Non merci » écrit [] et la demande ne revient pas. Sans nouveauté : une phrase vraie, pas de cadre vide. */
import { Volet } from "./volet";
import { useBureau } from "../lib/bureau";
import { TitreDepliable } from "./titre-depliable";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { actusFlux, chargerActuellesRss, chargerCatalogueScrutins } from "../lib/donnees";
import { FENETRE_ALERTES_JOURS, LIBELLE_ALERTE, dateFr, jourParis, nouveautes, titreLisible } from "@repere/core";
import { prochaineElection } from "../lib/elections";
import { useProfil } from "../lib/profil";
import { FILET, CIBLE, PAS, POLICE, RAYON, TYPO, couleurs } from "../lib/theme";
import { enfonce } from "./mouvement";
import { niveauTitre } from "./titre";

/* LA VISITE D'AVANT (ADR 0037) : lue une fois par ouverture, puis remplacée par le jour courant. `undefined` : pas encore lue. Une seule
   écriture par ouverture : effacer la date dans Réglages la laisse effacée jusqu'à la prochaine. */
let precedente: string | null | undefined;

type Nouveaute = { sujet: string; d: string; texte: string; lien?: string };

/* 09/12/2026 (porteur, mega-patch v3) : le style se calcule à chaque rendu. Calculé une fois au chargement du module, il
   gardait le fond du thème de l'ouverture (noir après une bascule vers le clair). Fond doux, bordure fine, sans ombre. */
const carteAlerte = () => ({ gap: PAS * 3, padding: PAS * 4, borderRadius: RAYON.carte, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: FILET.n2 });

function Action({ texte, onPress, plein = false, testID }: { texte: string; onPress: () => void; plein?: boolean; testID?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" testID={testID}
      style={({ pressed }) => [{ minHeight: CIBLE, paddingHorizontal: PAS * 4, borderRadius: RAYON.bloc, alignItems: "center", justifyContent: "center",
        backgroundColor: plein ? couleurs.encre : "transparent", borderWidth: plein ? 0 : 1, borderColor: couleurs.trait }, pressed && enfonce(true)]}>
      <Text style={[TYPO.reponse, { fontFamily: POLICE.texteMoyen, color: plein ? couleurs.sol : couleurs.encre }]}>{texte}</Text>
    </Pressable>
  );
}

export function BandeauAlertes({ insee }: { insee?: string | null }) {
  const { profil, modifier } = useProfil();
  const { bureau } = useBureau();
  const sujets = profil ? profil.alertes ?? null : null;
  const [liste, setListe] = useState<Nouveaute[] | null>(null);
  const cle = (sujets || []).join(",");
  useEffect(() => {
    if (!sujets?.length || precedente !== undefined) return;
    const jour = jourParis(new Date()), vuLe = profil?.vuLe ?? null;
    precedente = vuLe && vuLe < jour ? vuLe : null;
    if (vuLe !== jour) modifier({ vuLe: jour });
  }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  const depuis = profil?.vuLe ? precedente ?? null : null;
  useEffect(() => {
    if (!sujets || !sujets.length) return;
    let vivant = true;
    const jour = jourParis(new Date());
    Promise.all([chargerCatalogueScrutins(), sujets.includes("actus") && insee ? chargerActuellesRss() : Promise.resolve(null)])
      .then(([c, r]) => {
        if (!vivant) return;
        const sc = c.donnees ? ((c.donnees as { scrutins?: { n: string; d: string; t: string }[] }).scrutins || []).map(x => ({ ...x, t: titreLisible(x.t) })) : [];
        const ac = r && insee ? (actusFlux(r.donnees, insee, jour) as { titre: string; date: string; lien: string }[]) : [];
        const pe = prochaineElection(new Date());
        setListe(nouveautes({ sujets, aujourdhui: jour, scrutins: sc, actus: ac, depuis,
          election: pe ? { nom: pe.election.titre, jours: pe.jours } : null }) as Nouveaute[]);
      }).catch(() => { if (vivant) setListe([]); });
    return () => { vivant = false; };
  }, [cle, insee, depuis]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!profil) return null;
  /* Jamais demandé : une proposition, refusable en un geste. Rien ne bloque l'accueil. */
  if (sujets === null) {
    const corps = (<>
      <Text style={TYPO.note}>À chaque ouverture, Repère vous dit ce qui est paru sur vos sujets. Rien n'est envoyé.</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: PAS * 2 }}>
        <Action plein texte="Choisir mes sujets" testID="alertes-choisir" onPress={() => { modifier({ alertes: ["votes", "budgets", "elections", "actus"] }); router.push("/reglages"); }} />
        <Action texte="Non merci" testID="alertes-refuser" onPress={() => modifier({ alertes: [] })} />
      </View>
    </>);
    /* 27/12/2026 : une ligne à ouvrir au téléphone ; la bannière reste entière sur ordinateur. */
    return bureau ? (
      <View style={carteAlerte()} testID="alertes-proposition">
        <View style={{ flexDirection: "row", gap: PAS * 2, alignItems: "center" }}>
          <Ionicons name="notifications-outline" size={20} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
          <Text style={[TYPO.corps, { fontFamily: POLICE.titre, flex: 1 }]} {...niveauTitre(2)}>Être prévenu de ce qui change ?</Text>
        </View>
        {corps}
      </View>
    ) : <Volet testID="alertes-proposition" titre="Être prévenu de ce qui change ?">{corps}</Volet>;
  }
  if (!sujets.length || liste === null) return null;
  const faits = liste.filter(x => x.sujet !== "elections").length, quand = depuis ? ` depuis votre dernière visite le ${depuis.slice(8)}/${depuis.slice(5, 7)}` : " sur vos sujets";
  return (
    <View style={carteAlerte()} testID="alertes-bandeau">
      <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
        <Ionicons name="notifications-outline" size={20} color={couleurs.encre} accessible={false} importantForAccessibility="no" />
        <Text style={[TYPO.corps, { fontFamily: POLICE.titre, flex: 1 }]} {...niveauTitre(2)}>
          {faits ? `${faits} nouveauté${faits > 1 ? "s" : ""}${quand}` : `Rien de nouveau relevé${quand}`}
        </Text>
      </View>
      {liste.slice(0, 4).map((x, i) => (
        <View key={i} style={{ gap: 2 }}>
          <Text style={TYPO.note}>{LIBELLE_ALERTE[x.sujet as keyof typeof LIBELLE_ALERTE]}{x.sujet === "elections" ? "" : ` · ${dateFr(x.d)}`}</Text>
          <TitreDepliable texte={x.texte} style={TYPO.corps} />
        </View>
      ))}
      <Text style={TYPO.micro}>{depuis ? "Faits datés de ce jour ou après, sur vos sujets." : `Faits datés de ces ${FENETRE_ALERTES_JOURS} derniers jours.`} Aucune notification n'est envoyée.</Text>
      <Pressable onPress={() => router.push("/reglages")} accessibilityRole="link" style={({ pressed }) => [{ minHeight: CIBLE, justifyContent: "center", alignSelf: "flex-start" }, pressed && enfonce(true)]}>
        <Text style={[TYPO.note, { fontFamily: POLICE.texteMoyen, color: couleurs.lien }]}>Choisir mes sujets</Text>
      </Pressable>
    </View>
  );
}
