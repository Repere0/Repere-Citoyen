/* LE TABLEAU DE BORD DU BUREAU (dashboard desktop, porteur, 25/11/2026).
 *
 * Posé sur l'accueil quand l'écran fait 1024 px ou plus (lib/bureau.ts), SOUS la recherche de l'accueil, qui reste
 * la même (une seule logique de recherche). Des widgets en grille, chacun avec sa source en pied ; sans donnée, une
 * phrase vraie et un lien, jamais un cadre vide (invariant 5). Rien n'est classé (invariant 3) : « le dernier
 * scrutin » est le plus récent, jamais « le plus important », et l'écran le dit.
 * Graphiques : SVG du navigateur (le bureau n'existe que sur le web), aucune bibliothèque ajoutée (porteur,
 * 25/11/2026 : SVG natif plutôt que Recharts). Couleurs : celles des votes et de la jauge (palette.ts, invariant 7). */
import { createElement, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { MARQUE_DEFILEMENT } from "../../lib/defilement-ios";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { GLOSSAIRE, correspond, dateFr, definition, departementDe, motsCible, motsRecherche, jourParis, parHabitant, repartitionDepenses, titreLisible } from "@repere/core";
import { chargerCatalogueScrutins } from "../../lib/donnees";
import { useCommuneChoisie } from "../../lib/useCommune";
import { useCouleurVote } from "../../lib/couleur-vote";
import { CIBLE, JAUGE, PAS, POLICE, RAYON, TYPO, couleurs, TEINTES, type Echelon } from "../../lib/theme";
import { CerclesPouvoirs } from "../cercles-pouvoirs";
import { CARTE, CARTE_SURVOL, TRANSITION, useBureau } from "../../lib/bureau";
import { SemaineParlement } from "../semaine";
import { enfonce } from "../mouvement";
import { niveauTitre } from "../titre";
import { de } from "@repere/core";

/* ---------- briques ---------- */

function Widget({ titre, source, children, testID, lien, interactif = false, style }: { titre: string; source?: string | null; children: ReactNode; testID?: string; lien?: { texte: string; aller: () => void };
  /* La carte contient déjà des boutons (bulle « En clair »…) : elle n'est pas un lien en entier (pas de contrôle dans
     un contrôle) ; le lien est alors écrit en bas. */
  interactif?: boolean; style?: object }) {
  /* Refonte premium (porteur, 25/11/2026) : un filet fin, beaucoup d'air. 03/12/2026 (décisions 4 à 6) : ombre sur
     chaque carte ; une carte-lien monte de 2 px au survol, filet ambre ; liens et flèches à l'accent ambre. */
  const corps = (survol: boolean) => (
    <>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: PAS * 2 }}>
        <Text style={TYPO.etiquette} {...niveauTitre(2)}>{titre}</Text>
        {lien && !interactif ? <Ionicons name="arrow-forward" size={18} color={couleurs.accent}
          style={[{ transform: [{ translateX: survol ? 3 : 0 }] }, TRANSITION]} accessible={false} importantForAccessibility="no" /> : null}
      </View>
      <View style={{ flex: 1, gap: PAS * 4 }}>{children}</View>
      {lien && interactif ? (
        <Pressable onPress={lien.aller} accessibilityRole="link"
          style={({ pressed }) => [{ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, alignSelf: "flex-start" }, pressed && enfonce(true)]}>
          {st => (
            <>
              <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras, color: couleurs.accent }]}>{lien.texte}</Text>
              <Ionicons name="arrow-forward" size={18} color={couleurs.accent} style={[{ transform: [{ translateX: (st as { hovered?: boolean }).hovered ? 3 : 0 }] }, TRANSITION]} accessible={false} importantForAccessibility="no" />
            </>
          )}
        </Pressable>
      ) : null}
      {source ? <Text style={TYPO.micro} testID="widget-source">{source}</Text> : null}
    </>
  );
  const base = [{ flex: 1, gap: PAS * 3, padding: PAS * 6, borderRadius: RAYON.carte, borderWidth: 1, backgroundColor: couleurs.carte }, TRANSITION, style];
  if (!lien || interactif) return <View testID={testID} {...CARTE} style={[...base, { borderColor: couleurs.trait }]}>{corps(false)}</View>;
  return (
    <Pressable testID={testID} {...CARTE_SURVOL} onPress={lien.aller} accessibilityRole="link" accessibilityLabel={`${titre}. ${lien.texte}`}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [...base, { borderColor: hovered ? couleurs.sourd : couleurs.trait }, pressed && enfonce(true)]}>
      {st => corps(!!(st as { hovered?: boolean }).hovered)}
    </Pressable>
  );
}

/* « EN CLAIR » : un mot du dictionnaire, avec sa définition en bulle au survol (souris) ou au toucher. */
export function EnClair({ mot, texte }: { mot: string; texte?: string }) {
  const def = definition(mot) as { titre: string; corps: string } | null;
  const [ouvert, setOuvert] = useState(false);
  if (!def) return <Text style={TYPO.corps}>{texte || mot}</Text>;
  return (
    <View style={{ alignSelf: "flex-start", zIndex: ouvert ? 20 : 0 }}>
      <Pressable onPress={() => setOuvert(o => !o)} onHoverIn={() => setOuvert(true)} onHoverOut={() => setOuvert(false)}
        accessibilityRole="button" accessibilityLabel={`En clair : ${def.titre}`} accessibilityState={{ expanded: ouvert }} aria-expanded={ouvert}
        style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: PAS, minHeight: CIBLE, alignSelf: "flex-start" }, pressed && enfonce(true)]}>
        <Text style={[TYPO.corps, { fontFamily: POLICE.texteMoyen }]}>{texte || def.titre}</Text>
        <Ionicons name="help-circle-outline" size={18} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
      </Pressable>
      {ouvert ? (
        <View accessibilityLiveRegion="polite" style={{ position: "absolute", top: CIBLE, left: 0, width: 320, padding: PAS * 4, gap: PAS,
          borderRadius: RAYON.bloc, backgroundColor: couleurs.encre }}>
          <Text style={[TYPO.etiquette, { color: couleurs.sol }]}>En clair</Text>
          <Text style={[TYPO.note, { color: couleurs.sol }]}>{def.corps}</Text>
        </View>
      ) : null}
    </View>
  );
}

/* L'anneau, en SVG du navigateur. Les parts sont écrites à côté : la couleur ne porte jamais seule le sens. */
function Anneau({ parts, taille = 180 }: { parts: { valeur: number; couleur: string }[]; taille?: number }) {
  const r = 76, c = 2 * Math.PI * r, total = parts.reduce((a, p) => a + p.valeur, 0) || 1;
  let deja = 0;
  return createElement("svg", { width: taille, height: taille, viewBox: "0 0 180 180", role: "img", "aria-hidden": true },
    parts.map((p, i) => {
      const long = (p.valeur / total) * c;
      const el = createElement("circle", { key: i, cx: 90, cy: 90, r, fill: "none", stroke: p.couleur, strokeWidth: 16,
        strokeDasharray: `${long} ${c - long}`, strokeDashoffset: -deja, transform: "rotate(-90 90 90)" });
      deja += long;
      return el;
    }));
}

/* ---------- widgets ---------- */

type Scrutin = { n: string; d: string; t: string; dl?: string; sl?: string; dec?: { pour?: string; contre?: string; abstentions?: string } };

/* LES DERNIERS VOTES (refonte desktop, porteur, 03/12/2026) : quatre lignes compactes (cinq avant « Explorer »), du plus récent au plus ancien
   (un ordre de date, jamais d'importance, invariant 3) : la date, l'intitulé, le résultat écrit, et une barre
   pour / contre / abstention aux couleurs des votes (elles codent un fait, le mot reste écrit, invariant 7). */
/* « L'Assemblée nationale a adopté » → « Adopté » : le même fait, en un mot, pour tenir sur la ligne. */
const resultatCourt = (sl?: string) => !sl ? "" : /n'a pas adopt|rejet/i.test(sl) ? "Rejeté" : /adopt/i.test(sl) ? "Adopté" : sl;
function DerniersVotes() {
  const [liste, setListe] = useState<Scrutin[] | null | undefined>(undefined);
  const [src, setSrc] = useState<{ producteur?: string; maj?: string } | null>(null);
  const COULEUR = useCouleurVote();
  useEffect(() => {
    let vivant = true;
    chargerCatalogueScrutins().then(r => {
      if (!vivant) return;
      const d = r.donnees as { scrutins?: Scrutin[]; source?: { producteur?: string; maj?: string } } | null;
      setSrc(d?.source || null);
      setListe((d?.scrutins || []).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.d) && x.dec).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 4));
    }).catch(() => { if (vivant) setListe(null); });
    return () => { vivant = false; };
  }, []);
  const n = (x?: string) => Number(x || 0);
  return (
    <Widget testID="widget-votes" titre="Derniers votes à l'Assemblée" interactif lien={{ texte: "Tous les votes", aller: () => router.push("/scrutins") }}
      source={src && src.producteur ? `Source : ${src.producteur}${src.maj ? `, relevé le ${dateFr(src.maj)}` : ""}.` : null}>
      {liste === undefined ? null : !liste || !liste.length ? (
        <Text style={[TYPO.corps, { color: couleurs.sourd }]}>Les scrutins solennels publiés par l'Assemblée nationale ne sont pas encore sur cet appareil.</Text>
      ) : (
        <View>
          {liste.map(x => {
            const parts = [n(x.dec?.pour), n(x.dec?.contre), n(x.dec?.abstentions)];
            const total = parts.reduce((a, b) => a + b, 0) || 1;
            return (
              <Pressable key={x.n} testID="ligne-vote" onPress={() => router.push({ pathname: "/scrutins", params: { n: x.n } })} accessibilityRole="link"
                accessibilityLabel={`${x.dl || titreLisible(x.t)}, ${dateFr(x.d)}${x.sl ? `, ${x.sl}` : ""}`}
                style={({ pressed }) => [{ minHeight: CIBLE + 4, gap: PAS, paddingVertical: PAS * 2, paddingHorizontal: PAS * 2, marginHorizontal: -PAS * 2, borderRadius: RAYON.bloc - 4 }, TRANSITION, pressed && enfonce(true)]}>
                <Text numberOfLines={1} style={[TYPO.corps, { fontFamily: POLICE.texteMoyen }]}>{x.dl || titreLisible(x.t)}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 3 }}>
                  <Text style={[TYPO.micro, { width: 84, fontVariant: ["tabular-nums"] }]}>{x.d.split("-").reverse().join("/")}</Text>
                  <View style={{ flex: 1, flexDirection: "row", height: 6, borderRadius: 3, overflow: "hidden", gap: 2 }}>
                    {[COULEUR.p, COULEUR.c, COULEUR.a].map((c, i) => parts[i] ? <View key={i} style={{ flex: parts[i] / total, backgroundColor: c }} /> : null)}
                  </View>
                  <Text style={[TYPO.micro, { minWidth: 64, textAlign: "right", color: couleurs.encre }]}>{resultatCourt(x.sl)}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </Widget>
  );
}

/* MA COMMUNE (porteur, 03/12/2026) : le chiffre clé de la commune retenue, ses dépenses par habitant ; la recherche
   reste au-dessus, dans le bloc d'accueil (une seule logique de recherche). */
function MaCommune() {
  const { r } = useCommuneChoisie();
  const pret = r.pret ? r : null;
  const hab = pret && pret.d.exercice ? parHabitant(pret.d.exercice.ex) : null;
  const src = pret ? (pret.index?.sources?.comptes as { producteur?: string; maj?: string } | undefined) : undefined;
  /* Le sigle entre parenthèses (« OFGL ») plutôt que le nom complet : la source tient en deux lignes, entière. */
  const source = src && src.producteur ? `Source : ${/\(([^)]+)\)/.exec(src.producteur)?.[1] || src.producteur}${src.maj ? `, mis à jour le ${dateFr(src.maj)}` : ""}. Parts : calcul Repère.` : null;
  if (!pret || !hab || hab.depenses === null) {
    return (
      <Widget testID="widget-commune" titre={pret ? `Ma commune · ${pret.d.nomCommune}` : "Ma commune"}
        lien={pret ? { texte: "Tout sur ma commune", aller: () => router.navigate("/chez-vous") } : undefined}>
        <Text style={[TYPO.section, { fontFamily: POLICE.texte }]}>{pret ? `Les comptes ${de(pret.d.nomCommune)} ne sont pas publiés dans les données de Repère.` : "Tapez votre commune dans la recherche : ses dépenses par habitant s'afficheront ici, avec leur source."}</Text>
      </Widget>
    );
  }
  const dep = hab.depenses;
  /* 27/11/2026 : la règle unique de core (avant : chaque part arrondie à part, total 99 ou 101 possible). */
  const rep = repartitionDepenses(pret.d.exercice!.ex);
  const parts = rep ? [
    { cle: "Salaires", valeur: rep.sal, couleur: JAUGE.salaires },
    { cle: "Investissements", valeur: rep.inv, couleur: JAUGE.investissement },
    { cle: "Autres dépenses", valeur: rep.aut, couleur: JAUGE.autres },
  ] : null;
  return (
    <Widget testID="widget-commune" interactif titre={`Ma commune · ${pret.d.nomCommune}`} source={source}
      lien={{ texte: "Tout sur ma commune", aller: () => router.navigate("/chez-vous") }}>
      <View style={{ gap: PAS }}>
        {/* hors échelle : chiffre clé du bureau, 48 px en demi-gras (porteur : impactant mais fin). */}
        <Text testID="chiffre-cle" style={{ fontFamily: POLICE.donneeForte, fontSize: 48 /* hors échelle : chiffre clé du bureau, porteur 25/11/2026 */, lineHeight: 56, letterSpacing: -1.5, color: couleurs.encre, fontVariant: ["tabular-nums"] }}>
          {dep.toLocaleString("fr-FR")}{" "}€
        </Text>
        <Text style={[TYPO.corps, { color: couleurs.sourd }]}>dépensés par habitant en {pret.d.exercice!.an}</Text>
      </View>
      {parts ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: PAS * 6 }}>
          <Anneau parts={parts} taille={68} />
          <View style={{ flex: 1, gap: PAS * 2 }}>
            {parts.map(p => (
              <View key={p.cle} style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.couleur }} />
                <Text style={[TYPO.note, { flex: 1, color: couleurs.encre }]}>{p.cle}</Text>
                <Text style={[TYPO.note, { fontFamily: POLICE.donneeForte, color: couleurs.encre }]}>{p.valeur}{" "}%</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {/* Refonte desktop (03/12/2026) : recettes et encours de dette par habitant, publiés par l'OFGL (même source). */}
      <View style={{ flexDirection: "row", gap: PAS * 4 }}>
        {([["Recettes / habitant", hab.recettes], ["Dette / habitant", hab.dette]] as [string, number | null][]).map(([cle, v]) => (
          <View key={cle} testID="chiffre-secondaire" style={{ flex: 1, gap: 2, padding: PAS * 3, borderRadius: RAYON.bloc - 4, backgroundColor: couleurs.voile }}>
            <Text style={TYPO.micro} numberOfLines={1}>{cle}</Text>
            <Text style={[TYPO.section, { fontFamily: POLICE.donneeForte, fontVariant: ["tabular-nums"] }]}>{v === null ? "Non publié" : `${v.toLocaleString("fr-FR")} €`}</Text>
          </View>
        ))}
      </View>
    </Widget>
  );
}

function Agenda() {
  const { r } = useCommuneChoisie();
  if (!r.pret) return (
    <Widget testID="widget-agenda" titre="Cette semaine au Parlement">
      <Text style={[TYPO.section, { fontFamily: POLICE.texte }]}>L'agenda de l'Assemblée et du Sénat s'affiche ici une fois votre commune choisie.</Text>
    </Widget>
  );
  /* Le calendrier a déjà sa carte (ui/semaine.tsx) : on lui donne l'habit des autres cartes, sans l'emboîter. */
  return (
    <View testID="widget-agenda" style={{ flex: 1 }}>
      <SemaineParlement sp={r.d.semaineParlement} lu={r.agendaLu} nom={r.d.nomCommune}
        style={{ flex: 1, padding: PAS * 6, gap: PAS * 3, borderWidth: 1, borderColor: couleurs.trait, shadowOpacity: 0, elevation: 0 }} />
    </View>
  );
}

/* QUI DÉCIDE, EN MINIATURE (refonte desktop, porteur, 03/12/2026) : les cercles autour de chez vous ; un cercle
   touché ouvre la page « Qui décide » sur ce niveau. */
const NIVEAUX_MINI: { echelon: Echelon; niveau: string; institution: string }[] = [
  { echelon: "ville", niveau: "Commune", institution: "Conseil municipal" },
  { echelon: "agglo", niveau: "Intercommunalité", institution: "Conseil communautaire" },
  { echelon: "dept", niveau: "Département", institution: "Conseil départemental" },
  { echelon: "region", niveau: "Région", institution: "Conseil régional" },
  { echelon: "france", niveau: "Parlement", institution: "Assemblée nationale et Sénat" },
];
/* 09/12/2026 (porteur, mega-patch v3 : « des anneaux plus grands ») : la taille suit la largeur réellement disponible
   (dessin de base : 296 px), entre 0,8 et 1,17 fois : il grandit sans jamais sortir de la carte, et rapetisse sur un écran
   étroit (à 1 280 px, la carte n'a que 262 px utiles ; le dessin de 296 px y débordait déjà avant ce correctif).
   09/12/2026, 11 h 12 (porteur) : la colonne s'élargit (4 + 5 + 4) ; le plafond de 1,17 (346 px) et un espacement
   intérieur resserré gardent la page sans défilement à 1 440 x 900 (décision 2) : à 1,25, elle dépassait de 29 px. */
const BASE_ANNEAUX = 296;
const ECHELLE_MAX = 1.17;
function QuiDecideMini() {
  const [k, setK] = useState(1);
  return (
    <Widget testID="widget-qui-decide" titre="Qui décide" interactif style={{ gap: PAS * 2 }} lien={{ texte: "Qui décide quoi chez moi", aller: () => router.push("/qui-decide") }}>
      {/* Le sous-titre « Du plus proche au plus lointain » est retiré (09/12) : les étiquettes des anneaux disent déjà
          l'ordre, et sa hauteur revient aux anneaux sans faire défiler la page à 1 440 x 900 (décision 2). La boîte
          mesurée prend la largeur de la carte (alignSelf stretch, minWidth 0) : elle ne grandit pas avec son contenu. Pas
          d'overflow masqué : il rognait l'étiquette « Parlement », posée sur le haut de l'anneau extérieur. */}
      <View style={{ alignSelf: "stretch", minWidth: 0, alignItems: "center" }} onLayout={e => { const w = e.nativeEvent.layout.width; setK(Math.max(0.8, Math.min(ECHELLE_MAX, Math.floor((w / BASE_ANNEAUX) * 100) / 100))); }}>
        <CerclesPouvoirs echelle={k} niveaux={NIVEAUX_MINI} actif={null} sansLegende
          choisir={e => router.push({ pathname: "/qui-decide", params: { niveau: e } })} />
      </View>
    </Widget>
  );
}

/* LE SAVIEZ-VOUS ? (refonte desktop, porteur, 03/12/2026) : le mot du jour, pris dans le dictionnaire citoyen (même
   mot pour tous un jour donné, à l'heure de Paris). Les sigles de partis n'en sont jamais (neutralité). */
const SIGLES_PARTIS = ["ps", "lr", "rn", "lfi", "eelv", "epr", "pcf", "modem", "hor", "dem", "gdr", "liot", "udi"];
function LeSaviezVous() {
  const cle = useMemo(() => {
    const cles = Object.keys(GLOSSAIRE).filter(k => !SIGLES_PARTIS.includes(k));
    const n = [...jourParis(new Date())].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    return cles[n % cles.length];
  }, []);
  const def = definition(cle) as { titre: string; corps: string };
  return (
    <Widget testID="widget-mot" titre="Le saviez-vous ?" source="Dictionnaire citoyen de Repère : un mot par jour."
      lien={{ texte: "Tester ses connaissances au quiz", aller: () => router.push("/quiz") }}>
      <Text style={[TYPO.section, { fontFamily: POLICE.titre }]}>{def.titre}</Text>
      <Text style={[TYPO.corps, { color: couleurs.sourd }]} numberOfLines={3}>{def.corps}</Text>
    </Widget>
  );
}

/* LA CARTE DE L'ÎLE-DE-FRANCE, en PLAN SCHÉMATIQUE (onboarding, porteur 26/11/2026) : les 8 départements à leur place
   relative, pas leur forme. Les vrais contours (IGN, Licence ouverte) demandent un fichier que la collecte ne publie
   pas : on ne dessine pas une forme inventée en la présentant comme réelle, et la source le dit. Un département
   ouvre la liste de ses communes, de A à Z (aucun tri par une valeur, invariant 3). */
/* 10/12/2026 (porteur, P0 : « les tuiles sont énormes, c'est le chaos ») : une grille 3 x 3 de petites cases, Paris au
   centre, chaque département à sa place cardinale approximative (78 nord-ouest, 95 nord, 93 nord-est, 92 ouest,
   77 est, 91 sud-ouest, 94 sud) ; la case sud-est reste vide. Un plan, pas une carte : la légende le dit. */
const PLAN: [string, number, number][] = [ // code, colonne, ligne (grille 3 x 3)
  ["78", 0, 0], ["95", 1, 0], ["93", 2, 0], ["92", 0, 1], ["75", 1, 1], ["77", 2, 1], ["91", 0, 2], ["94", 1, 2],
];
const CASE = { largeur: 104, hauteur: 64 };
const NOMS_DEP: Record<string, string> = { "75": "Paris", "77": "Seine-et-Marne", "78": "Yvelines", "91": "Essonne", "92": "Hauts-de-Seine", "93": "Seine-Saint-Denis", "94": "Val-de-Marne", "95": "Val-d'Oise" };

/* 09/12/2026, 12 h 33 (porteur : « une scrollbar native grise très moche », « les deux autres cartes s'étirent ») :
   une recherche au-dessus de la liste (dans le département choisi, sinon dans toute l'Île-de-France), six communes,
   puis « Voir les N communes » ; la liste complète défile dans une boîte de hauteur fixe, sans barre visible, avec un
   fondu en bas. Séparations de 1 px. Ordre de A à Z, jamais une valeur (invariant 3). */
const COMMUNES_VISIBLES = 6;
export function CarteIdf({ communes, ouvrir }: { communes: [string, string, ...unknown[]][]; ouvrir: (insee: string, nom: string) => void }) {
  const [dep, setDep] = useState<string | null>(null);
  const [saisie, setSaisie] = useState("");
  const [toutes, setToutes] = useState(false);
  const liste = useMemo(() => {
    const cherches = motsRecherche(saisie);
    return communes.filter(c => (!dep || departementDe(c[0]) === dep) && (!cherches.length || correspond(cherches, motsCible(c[1]))))
      .sort((a, b) => a[1].localeCompare(b[1], "fr"));
  }, [dep, communes, saisie]);
  const choisirDep = (d: string | null) => { setDep(d); setToutes(false); };
  const actifRecherche = !!saisie.trim();
  const montrees = toutes ? liste : liste.slice(0, COMMUNES_VISIBLES);
  const ligne = (c: [string, string, ...unknown[]], i: number) => (
    <Pressable key={c[0]} testID="idf-commune" onPress={() => ouvrir(c[0], c[1])} accessibilityRole="button" accessibilityLabel={`Ouvrir ${c[1]}`}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ minHeight: 44, justifyContent: "center", paddingHorizontal: PAS * 2,
        borderTopWidth: i ? 1 : 0, borderTopColor: couleurs.trait, backgroundColor: hovered ? couleurs.voile : "transparent" }, TRANSITION, pressed && enfonce(true)]}>
      <Text style={TYPO.corps}>{c[1]}</Text>
    </Pressable>
  );
  return (
    <Widget testID="widget-carte" titre="L'Île-de-France, département par département"
      source="Plan schématique : chaque case est un département à sa place relative, pas sa forme réelle. Communes : découpage administratif Etalab.">
      <View style={{ flexDirection: "row", gap: PAS * 6, flexWrap: "wrap" }}>
        {/* minWidth 0 (09/12) : à 320, la grille dépassait de la carte depuis l'élargissement de « Qui décide » (#98). */}
        {/* Un fond discret : les anneaux du logo, comme les couronnes autour de Paris (décoratif, caché aux lecteurs). */}
        <View style={{ flexBasis: "100%", alignItems: "center", justifyContent: "center", paddingVertical: PAS * 4, borderRadius: RAYON.bloc, backgroundColor: couleurs.voile, overflow: "hidden" }}>
        {[300, 200].map(d => (
          <View key={d} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden
            style={{ position: "absolute", width: d, height: d, borderRadius: d / 2, borderWidth: 1, borderColor: couleurs.trait }} />
        ))}
        <View testID="idf-grille" style={{ gap: PAS * 2 }} accessibilityRole="radiogroup" aria-label="Départements d'Île-de-France">
          {[0, 1, 2].map(ligne => (
            <View key={ligne} style={{ flexDirection: "row", gap: PAS * 2 }}>
              {[0, 1, 2].map(col => {
                const x = PLAN.find(p => p[1] === col && p[2] === ligne);
                /* Chaque case dans un emballage identique, pleine ou vide : sans lui, les rangées à case vide
                   (95 ; 91, 94, 77) se décalaient de 14 px par rapport à la rangée pleine (mesuré le 26/11). */
                if (!x) return <View key={col} style={{ width: CASE.largeur, height: CASE.hauteur }} />;
                const actif = dep === x[0];
                return (
                  <View key={col} style={{ width: CASE.largeur }}>
                  <Pressable onPress={() => choisirDep(actif ? null : x[0])} accessibilityRole="radio" accessibilityState={{ checked: actif }} aria-checked={actif}
                    accessibilityLabel={`${NOMS_DEP[x[0]]} (${x[0]})`} testID={`dep-${x[0]}`}
                    /* 09/12/2026 (porteur, mega-patch v3 : « un code couleur léger par département ») : chaque case prend la
                       teinte de l'échelon département (cuivre, ADR 0020), la même pour les huit : une couleur par
                       département serait une palette neuve (invariant 7) et pourrait se lire comme un ordre de valeur. Choisie,
                       la case passe au cuivre plein, texte blanc (5:1). */
                    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ height: CASE.hauteur, paddingHorizontal: PAS, borderRadius: RAYON.bloc - 4, justifyContent: "center", alignItems: "center",
                      borderWidth: 1, borderColor: actif || hovered ? couleurs.dept : couleurs.trait, backgroundColor: actif ? couleurs.dept : TEINTES.dept }, TRANSITION, pressed && enfonce(true)]}>
                    {/* Le numéro, puis le nom entier. */}
                    <Text style={[TYPO.reponse, { color: actif ? couleurs.blanc : couleurs.encre }]}>{x[0]}</Text>
                    {/* Le nom entier, coupé aux traits d'union (« Seine-Saint- / Denis »), jamais abrégé. */}
                    <Text numberOfLines={2} style={[TYPO.micro, { fontSize: 12, lineHeight: 14, textAlign: "center", color: actif ? couleurs.blanc : couleurs.sourd }]}>{NOMS_DEP[x[0]].replace(/-/g, "-\u200B")}</Text>
                  </Pressable>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
        </View>
        <View style={{ flexGrow: 2, flexBasis: 0, minWidth: 260, gap: PAS * 2 }}>
          <TextInput testID="idf-recherche" value={saisie} onChangeText={t => { setSaisie(t); setToutes(false); }}
            placeholder={dep ? `Une commune en ${NOMS_DEP[dep]}` : "Le nom de votre commune"} placeholderTextColor={couleurs.sourd}
            accessibilityLabel={dep ? `Chercher une commune en ${NOMS_DEP[dep]}` : "Chercher une commune d'Île-de-France"}
            style={[TYPO.corps, { minHeight: CIBLE, paddingHorizontal: PAS * 3, borderRadius: RAYON.bloc, borderWidth: 1, borderColor: couleurs.trait, color: couleurs.encre }]} />
          {!communes.length ? <Text style={TYPO.corps}>La liste des communes n'est pas encore chargée sur cet appareil.</Text>
          : !dep && !actifRecherche ? <Text style={[TYPO.corps, { color: couleurs.sourd }]}>Choisissez un département, ou tapez le nom de votre commune.</Text>
          : !liste.length ? <Text style={TYPO.corps}>Aucune commune « {saisie.trim()} »{dep ? ` en ${NOMS_DEP[dep]}` : " en Île-de-France"}.</Text>
          : (
            <>
              <Text style={TYPO.note}>{liste.length.toLocaleString("fr-FR")} commune{liste.length > 1 ? "s" : ""}{dep ? ` en ${NOMS_DEP[dep]}` : " en Île-de-France"}, de A à Z</Text>
              {toutes ? (
                <View style={{ position: "relative" }}>
                  <ScrollView {...MARQUE_DEFILEMENT} style={{ maxHeight: 264 }} showsVerticalScrollIndicator={false} testID="idf-defilement">
                    {montrees.map(ligne)}
                  </ScrollView>
                  {/* Un fondu en trois paliers, à la couleur de la carte : il dit qu'il reste des communes plus bas. */}
                  <View testID="idf-fondu" pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
                    {[0.35, 0.7, 0.95].map(o => <View key={o} style={{ height: 8, backgroundColor: couleurs.carte, opacity: o }} />)}
                  </View>
                </View>
              ) : montrees.map(ligne)}
              {!toutes && liste.length > COMMUNES_VISIBLES ? (
                <Pressable onPress={() => setToutes(true)} accessibilityRole="button" accessibilityLabel={`Voir les ${liste.length.toLocaleString("fr-FR")} communes`}
                  style={({ pressed }) => [{ minHeight: CIBLE, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: PAS * 2 }, pressed && enfonce(true)]}>
                  <Text style={[TYPO.corps, { fontFamily: POLICE.texteGras, color: couleurs.accent }]}>Voir les {liste.length.toLocaleString("fr-FR")} communes</Text>
                  <Ionicons name="chevron-down" size={16} color={couleurs.accent} accessible={false} importantForAccessibility="no" />
                </Pressable>
              ) : null}
            </>
          )}
        </View>
      </View>
    </Widget>
  );
}

/* EXPLORER (porteur, 03/12/2026, décision 10) : des portes vers les sujets que Repère couvre vraiment (jamais un
   sujet sans données : « le budget de l'État » n'y est pas, Repère ne le publie pas). */
const SUJETS_EXPLORER: { texte: string; chemin: string; icone: keyof typeof Ionicons.glyphMap }[] = [
  { texte: "Mon budget", chemin: "/chez-vous", icone: "wallet-outline" },
  { texte: "Les votes", chemin: "/scrutins", icone: "megaphone-outline" },
  { texte: "Les élus", chemin: "/elus", icone: "people-outline" },
  { texte: "Les lois en cours", chemin: "/actus", icone: "document-text-outline" },
  { texte: "Qui décide", chemin: "/qui-decide", icone: "git-network-outline" },
  { texte: "Présidentielle 2027", chemin: "/presidentielle-2027", icone: "flag-outline" },
];
function Explorer() {
  return (
    <View testID="explorer" style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: PAS * 2 }} accessibilityLabel="Explorer">
      <Text style={[TYPO.etiquette, { marginRight: PAS * 2 }]} {...niveauTitre(2)}>Explorer</Text>
      {SUJETS_EXPLORER.map(x => (
        <Pressable key={x.chemin} testID="explorer-sujet" {...CARTE_SURVOL} onPress={() => router.push(x.chemin as never)} accessibilityRole="link"
          style={({ pressed }) => [{ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, paddingHorizontal: PAS * 4,
            borderRadius: RAYON.pastille, backgroundColor: couleurs.carte, borderWidth: 1, borderColor: couleurs.trait }, TRANSITION, pressed && enfonce(true)]}>
          <Ionicons name={x.icone} size={16} color={couleurs.accent} accessible={false} importantForAccessibility="no" />
          <Text style={[TYPO.note, { fontFamily: POLICE.texteMoyen, color: couleurs.encre }]}>{x.texte}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/* ---------- la grille ---------- */

/* LE COCKPIT (refonte desktop, porteur, 03/12/2026, décision 4) : grille de 12 colonnes, deux lignes, sans défilement
   à 1 440 x 900. Ligne 1 : Ma commune (chiffre clé ; sans commune, la carte d'IDF), Qui décide, Derniers votes
   (4 + 4 + 4). Ligne 2 : l'agenda de la semaine (8), Le saviez-vous ? (4). En lg (moins de 1 280 px), la ligne 1
   passe à 6 + 6 puis 12 ; chaque carte garde sa hauteur de contenu. */
/* LE MOTIF DES CERCLES (porteur, 10/12/2026) : les anneaux du logo, en filigrane derrière l'accueil de l'ordinateur.
   Décoratif seulement (caché aux lecteurs d'écran, ne prend aucun clic) ; l'encre au trait du thème, jamais une couleur
   de donnée (invariant 7). */
function Filigrane() {
  const anneaux = [720, 520, 320];
  return (
    <View testID="filigrane-cercles" pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden
      style={{ position: "absolute", top: -260, right: -220, width: 720, height: 720, alignItems: "center", justifyContent: "center", zIndex: -1 }}>
      {anneaux.map((d, i) => (
        <View key={d} style={{ position: "absolute", width: d, height: d, borderRadius: d / 2, borderWidth: i === anneaux.length - 1 ? 24 : 2, borderColor: couleurs.trait, opacity: 0.25 }} />
      ))}
    </View>
  );
}

export function TableauDeBord({ communes, ouvrir, aCommune }: { communes: [string, string, ...unknown[]][]; ouvrir: (insee: string, nom: string) => void; aCommune: boolean }) {
  const { large } = useBureau();
  const rangee = (cle: string, cartes: [number, ReactNode][]) => (
    /* 09/12/2026, 12 h 33 (porteur) : « flex-start », chaque carte à la hauteur de son contenu ; en « stretch », la
       liste des communes étirait « Qui décide » et « Derniers votes » et y laissait de grands vides. */
    <View key={cle} testID="rangee" style={{ flexDirection: "row", flexWrap: large ? "nowrap" : "wrap", gap: PAS * 4, alignItems: "flex-start" }}>
      {cartes.map(([n, c], i) => (
        <View key={i} testID={`colonnes-${n}`} style={{ flex: n, flexBasis: large ? 0 : n >= 8 ? "100%" : "45%", minWidth: 0, display: "flex" }}>{c}</View>
      ))}
    </View>
  );
  return (
    <View testID="tableau-de-bord" style={{ gap: PAS * 3, marginTop: 0, position: "relative" }}>
      <Filigrane />
      <Explorer />
      {rangee("1", [[4, aCommune ? <MaCommune /> : <CarteIdf communes={communes} ouvrir={ouvrir} />], [5, <QuiDecideMini />], [4, <DerniersVotes />]])}
      {rangee("2", [[8, <Agenda />], [4, <LeSaviezVous />]])}
    </View>
  );
}
