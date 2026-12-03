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
import { Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { dateFr, definition, departementDe, parHabitant, repartitionDepenses, titreLisible } from "@repere/core";
import { chargerCatalogueScrutins } from "../../lib/donnees";
import { useCommuneChoisie } from "../../lib/useCommune";
import { useCouleurVote } from "../../lib/couleur-vote";
import { CIBLE, JAUGE, PAS, POLICE, RAYON, TYPO, couleurs } from "../../lib/theme";
import { TRANSITION, useBureau } from "../../lib/bureau";
import { useSelection } from "../../lib/selection";
import { faitsAffichables, repereDuJourPour } from "../../lib/repere-jour";
import { SemaineParlement } from "../semaine";
import { enfonce } from "../mouvement";
import { niveauTitre } from "../titre";
import { de } from "@repere/core";

/* ---------- briques ---------- */

function Widget({ titre, source, children, testID, lien, interactif = false, style }: { titre: string; source?: string | null; children: ReactNode; testID?: string; lien?: { texte: string; aller: () => void };
  /* La carte contient déjà des boutons (bulle « En clair »…) : elle n'est pas un lien en entier (pas de contrôle dans
     un contrôle) ; le lien est alors écrit en bas. */
  interactif?: boolean; style?: object }) {
  /* Refonte premium (porteur, 25/11/2026) : un filet fin, aucune ombre, beaucoup d'air. Au survol, le filet se
     fonce et la flèche avance, en 200 ms. */
  const corps = (survol: boolean) => (
    <>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: PAS * 2 }}>
        <Text style={TYPO.etiquette} {...niveauTitre(2)}>{titre}</Text>
        {lien && !interactif ? <Ionicons name="arrow-forward" size={18} color={survol ? couleurs.encre : couleurs.sourd}
          style={[{ transform: [{ translateX: survol ? 3 : 0 }] }, TRANSITION]} accessible={false} importantForAccessibility="no" /> : null}
      </View>
      <View style={{ flex: 1, gap: PAS * 4 }}>{children}</View>
      {lien && interactif ? (
        <Pressable onPress={lien.aller} accessibilityRole="link"
          style={({ pressed }) => [{ minHeight: CIBLE, flexDirection: "row", alignItems: "center", gap: PAS * 2, alignSelf: "flex-start" }, pressed && enfonce(true)]}>
          {st => (
            <>
              <Text style={[TYPO.corps, { fontFamily: POLICE.texteMoyen, color: couleurs.lien }]}>{lien.texte}</Text>
              <Ionicons name="arrow-forward" size={18} color={couleurs.lien} style={[{ transform: [{ translateX: (st as { hovered?: boolean }).hovered ? 3 : 0 }] }, TRANSITION]} accessible={false} importantForAccessibility="no" />
            </>
          )}
        </Pressable>
      ) : null}
      {source ? <Text style={TYPO.micro} testID="widget-source">{source}</Text> : null}
    </>
  );
  const base = [{ flex: 1, gap: PAS * 4, padding: PAS * 8, borderRadius: RAYON.carte, borderWidth: 1, backgroundColor: couleurs.carte }, TRANSITION, style];
  if (!lien || interactif) return <View testID={testID} style={[...base, { borderColor: couleurs.trait }]}>{corps(false)}</View>;
  return (
    <Pressable testID={testID} onPress={lien.aller} accessibilityRole="link" accessibilityLabel={`${titre}. ${lien.texte}`}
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

function DerniersScrutins() {
  const [s, setS] = useState<Scrutin | null | undefined>(undefined);
  const [suivants, setSuivants] = useState<Scrutin[]>([]);
  const [src, setSrc] = useState<{ producteur?: string; maj?: string } | null>(null);
  const COULEUR = useCouleurVote();
  useEffect(() => {
    let vivant = true;
    chargerCatalogueScrutins().then(r => {
      if (!vivant) return;
      const d = r.donnees as { scrutins?: Scrutin[]; source?: { producteur?: string; maj?: string } } | null;
      const liste = (d?.scrutins || []).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.d) && x.dec);
      setSrc(d?.source || null);
      /* Du plus récent au plus ancien : un ordre de date, jamais d'importance (invariant 3). */
      const parDate = liste.slice().sort((a, b) => b.d.localeCompare(a.d));
      setS(parDate[0] || null);
      setSuivants(parDate.slice(1, 4));
    }).catch(() => { if (vivant) setS(null); });
    return () => { vivant = false; };
  }, []);
  const n = (x?: string) => Number(x || 0);
  const parts = s && s.dec ? [
    { cle: "Pour", v: n(s.dec.pour), couleur: COULEUR.p },
    { cle: "Contre", v: n(s.dec.contre), couleur: COULEUR.c },
    { cle: "Abstention", v: n(s.dec.abstentions), couleur: COULEUR.a },
  ] : [];
  const total = parts.reduce((a, p) => a + p.v, 0);
  return (
    <Widget testID="widget-scrutin" titre="Les derniers scrutins solennels" interactif
      source={src && src.producteur ? `Source : ${src.producteur}${src.maj ? `, relevé le ${dateFr(src.maj)}` : ""}. Du plus récent au plus ancien, pas du « plus important ».` : null}
      lien={{ texte: "Tous les votes au Parlement", aller: () => router.push("/scrutins") }}>
      {s === undefined ? <Text style={TYPO.note}>Chargement…</Text> : s === null || !total ? (
        <Text style={TYPO.corps}>Le catalogue des scrutins n'a pas pu être lu sur cet appareil. La page du Parlement dit pourquoi.</Text>
      ) : (
        <>
          <Text style={TYPO.note}>{dateFr(s.d)} · Assemblée nationale · {total.toLocaleString("fr-FR")} députés ont voté</Text>
          <Text style={[TYPO.section, { fontFamily: POLICE.titre }]}>{s.dl || titreLisible(s.t)}</Text>
          {s.sl ? <Text style={[TYPO.corps, { color: couleurs.sourd }]}>Résultat : {s.sl}.</Text> : null}
          <View style={{ flexDirection: "row", height: 8, borderRadius: 4, overflow: "hidden", gap: 2, backgroundColor: couleurs.voile }} accessible={false}>
            {parts.filter(p => p.v > 0).map(p => <View key={p.cle} style={{ flex: p.v, backgroundColor: p.couleur }} />)}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: PAS * 6, rowGap: PAS }}>
            {parts.map(p => (
              <View key={p.cle} style={{ flexDirection: "row", alignItems: "center", gap: PAS * 2 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.couleur }} />
                <Text style={[TYPO.note, { color: couleurs.encre }]}>{p.cle} <Text style={{ fontFamily: POLICE.donneeForte }}>{p.v.toLocaleString("fr-FR")}</Text></Text>
              </View>
            ))}
          </View>
          <EnClair mot="scrutin solennel" texte="Qu'est-ce qu'un scrutin solennel ?" />
          {suivants.length ? (
            <View style={{ borderTopWidth: 1, borderTopColor: couleurs.trait }}>
              {suivants.map(x => (
                <Pressable key={x.n} onPress={() => router.push({ pathname: "/scrutins", params: { n: x.n } })} accessibilityRole="link"
                  accessibilityLabel={`${x.dl || titreLisible(x.t)}, ${dateFr(x.d)}`}
                  style={({ pressed }) => [{ minHeight: CIBLE + 8, flexDirection: "row", alignItems: "center", gap: PAS * 4, paddingVertical: PAS * 2, paddingHorizontal: PAS * 2, marginHorizontal: -PAS * 2, borderRadius: RAYON.bloc - 4, borderBottomWidth: 1, borderBottomColor: couleurs.trait }, TRANSITION, pressed && enfonce(true)]}>
                  <Text style={[TYPO.note, { width: 132, fontVariant: ["tabular-nums"] }]}>{dateFr(x.d)}</Text>
                  <Text numberOfLines={1} style={[TYPO.corps, { flex: 1, fontFamily: POLICE.texteMoyen }]}>{x.dl || titreLisible(x.t)}</Text>
                  <Ionicons name="chevron-forward" size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
                </Pressable>
              ))}
            </View>
          ) : null}
        </>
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
  const source = src && src.producteur ? `Source : ${src.producteur}${src.maj ? `, mis à jour le ${dateFr(src.maj)}` : ""}. Parts : calcul Repère.` : null;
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
          <Anneau parts={parts} taille={112} />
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
      <EnClair mot="investissement" texte="Investir, ça veut dire quoi ?" />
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
        style={{ flex: 1, padding: PAS * 8, gap: PAS * 4, borderWidth: 1, borderColor: couleurs.trait, shadowOpacity: 0, elevation: 0 }} />
    </View>
  );
}

/* LE REPÈRE DU JOUR (porteur, 03/12/2026) : le premier fait du jour de la commune, le même que la page « Repère du
   jour » (lib/repere-jour.ts), avec sa source. Sans commune, ou sans fait sourcé, une phrase vraie (invariant 5). */
function RepereDuJour() {
  const { r } = useCommuneChoisie();
  const { choix } = useSelection();
  const premier = r.pret ? (() => { const { faits, sources } = repereDuJourPour(r, r.d.nomCommune, choix ? choix.insee : "", "france"); return faitsAffichables(faits, sources)[0] || null; })() : null;
  return (
    <Widget testID="widget-repere-jour" titre="Le Repère du jour" source={premier ? `Source : ${premier.src.producteur}.` : null}
      lien={r.pret ? { texte: "Tous les faits du jour", aller: () => router.push("/repere-du-jour") } : undefined}>
      <Text style={[TYPO.section, { fontFamily: premier ? POLICE.titre : POLICE.texte }]}>
        {premier ? premier.f.texte : r.pret ? "Les données publiées ne permettent pas, aujourd'hui, de tirer un fait pour cette commune." : "Choisissez votre commune : un fait sourcé sur elle s'affichera ici chaque jour."}
      </Text>
    </Widget>
  );
}

/* LES RACCOURCIS (porteur, 03/12/2026) : les outils de Repère, à un clic. Une liste de liens, sans chiffre. */
const RACCOURCIS: { chemin: string; texte: string; sous: string; icone: keyof typeof Ionicons.glyphMap }[] = [
  { chemin: "/outils", texte: "Services publics", sous: "Les démarches officielles", icone: "apps-outline" },
  { chemin: "/presidentielle-2027", texte: "Présidentielle 2027", sous: "Les étapes, les règles, les candidats", icone: "flag-outline" },
  { chemin: "/quiz", texte: "Quiz", sous: "Tester sa culture civique", icone: "school-outline" },
  { chemin: "/dictionnaire", texte: "Dictionnaire", sous: "Les mots de la vie publique", icone: "book-outline" },
];
function Raccourcis() {
  return (
    <Widget testID="widget-raccourcis" titre="Raccourcis">
      <View>
        {RACCOURCIS.map(x => (
          <Pressable key={x.chemin} onPress={() => router.push(x.chemin as never)} accessibilityRole="link" accessibilityLabel={`${x.texte} : ${x.sous}`}
            style={({ pressed }) => [{ minHeight: CIBLE + 8, flexDirection: "row", alignItems: "center", gap: PAS * 3, paddingHorizontal: PAS * 2, marginHorizontal: -PAS * 2, borderRadius: RAYON.bloc - 4 }, TRANSITION, pressed && enfonce(true)]}>
            <Ionicons name={x.icone} size={20} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
            <View style={{ flex: 1 }}>
              <Text style={[TYPO.corps, { fontFamily: POLICE.texteMoyen }]}>{x.texte}</Text>
              <Text style={TYPO.note} numberOfLines={1}>{x.sous}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={couleurs.sourd} accessible={false} importantForAccessibility="no" />
          </Pressable>
        ))}
      </View>
    </Widget>
  );
}

/* LA CARTE DE L'ÎLE-DE-FRANCE, en PLAN SCHÉMATIQUE (onboarding, porteur 26/11/2026) : les 8 départements à leur place
   relative, pas leur forme. Les vrais contours (IGN, Licence ouverte) demandent un fichier que la collecte ne publie
   pas : on ne dessine pas une forme inventée en la présentant comme réelle, et la source le dit. Un département
   ouvre la liste de ses communes, de A à Z (aucun tri par une valeur, invariant 3). */
const PLAN: [string, number, number][] = [ // code, colonne, ligne (grille 4 x 3)
  ["95", 1, 0], ["78", 0, 1], ["92", 1, 1], ["75", 2, 1], ["93", 3, 1], ["91", 1, 2], ["94", 2, 2], ["77", 3, 2],
];
const NOMS_DEP: Record<string, string> = { "75": "Paris", "77": "Seine-et-Marne", "78": "Yvelines", "91": "Essonne", "92": "Hauts-de-Seine", "93": "Seine-Saint-Denis", "94": "Val-de-Marne", "95": "Val-d'Oise" };

export function CarteIdf({ communes, ouvrir }: { communes: [string, string, ...unknown[]][]; ouvrir: (insee: string, nom: string) => void }) {
  const [dep, setDep] = useState<string | null>(null);
  const liste = useMemo(() => (dep ? communes.filter(c => departementDe(c[0]) === dep).sort((a, b) => a[1].localeCompare(b[1], "fr")) : []), [dep, communes]);
  return (
    <Widget testID="widget-carte" titre="L'Île-de-France, département par département"
      source="Plan schématique : chaque case est un département à sa place relative, pas sa forme réelle. Communes : découpage administratif Etalab.">
      <View style={{ flexDirection: "row", gap: PAS * 6, flexWrap: "wrap" }}>
        <View style={{ flexGrow: 3, flexBasis: 0, minWidth: 320, gap: PAS }} accessibilityRole="radiogroup" aria-label="Départements d'Île-de-France">
          {[0, 1, 2].map(ligne => (
            <View key={ligne} style={{ flexDirection: "row", gap: PAS }}>
              {[0, 1, 2, 3].map(col => {
                const x = PLAN.find(p => p[1] === col && p[2] === ligne);
                /* Chaque case dans un emballage identique, pleine ou vide : sans lui, les rangées à case vide
                   (95 ; 91, 94, 77) se décalaient de 14 px par rapport à la rangée pleine (mesuré le 26/11). */
                if (!x) return <View key={col} style={{ flex: 1, flexBasis: 0, minWidth: 0 }} />;
                const actif = dep === x[0];
                return (
                  <View key={col} style={{ flex: 1, flexBasis: 0, minWidth: 0 }}>
                  <Pressable onPress={() => setDep(actif ? null : x[0])} accessibilityRole="radio" accessibilityState={{ checked: actif }} aria-checked={actif}
                    accessibilityLabel={`${NOMS_DEP[x[0]]} (${x[0]})`} testID={`dep-${x[0]}`}
                    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ minHeight: 72, padding: PAS * 2, borderRadius: RAYON.bloc, justifyContent: "center",
                      borderWidth: 1, borderColor: actif || hovered ? couleurs.encre : couleurs.trait, backgroundColor: actif ? couleurs.encre : couleurs.voile }, TRANSITION, pressed && enfonce(true)]}>
                    <Text style={[TYPO.corps, { fontFamily: POLICE.section, color: actif ? couleurs.sol : couleurs.encre }]}>{x[0]}</Text>
                    <Text numberOfLines={2} style={[TYPO.note, { color: actif ? couleurs.sol : couleurs.sourd }]}>{NOMS_DEP[x[0]]}</Text>
                  </Pressable>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
        <View style={{ flexGrow: 2, flexBasis: 0, minWidth: 260, gap: PAS }}>
          {dep ? (
            liste.length ? (
              <>
                <Text style={TYPO.note}>{liste.length.toLocaleString("fr-FR")} communes en {NOMS_DEP[dep]}, de A à Z</Text>
                <View style={{ maxHeight: 264, overflow: "scroll" as never, gap: 2 }}>
                  {liste.map(c => (
                    <Pressable key={c[0]} onPress={() => ouvrir(c[0], c[1])} accessibilityRole="button" accessibilityLabel={`Ouvrir ${c[1]}`}
                      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [{ minHeight: 44, justifyContent: "center", paddingHorizontal: PAS * 2, borderRadius: RAYON.bloc - 4, backgroundColor: hovered ? couleurs.voile : "transparent" }, TRANSITION, pressed && enfonce(true)]}>
                      <Text style={TYPO.corps}>{c[1]}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : <Text style={TYPO.corps}>La liste des communes n'est pas encore chargée sur cet appareil.</Text>
          ) : <Text style={[TYPO.corps, { color: couleurs.sourd }]}>Choisissez un département pour voir ses communes, ou tapez le nom de la vôtre dans la recherche.</Text>}
        </View>
      </View>
    </Widget>
  );
}

/* ---------- la grille ---------- */

/* Porteur, 03/12/2026 (chantier Desktop Dashboard, décision 2) : une grille de 12 colonnes, en deux colonnes.
   À gauche (8) : « Ma commune » (ou, sans commune, la carte de l'Île-de-France pour la choisir) et les derniers
   scrutins. À droite (4) : le Repère du jour, l'agenda de la semaine, les raccourcis. En lg (1024 à 1279 px, il reste
   environ 720 px), la colonne de 4 passe sous celle de 8. Chaque carte prend la hauteur de son contenu. */
export function TableauDeBord({ communes, ouvrir, aCommune }: { communes: [string, string, ...unknown[]][]; ouvrir: (insee: string, nom: string) => void; aCommune: boolean }) {
  const { large } = useBureau();
  const colonnes: [number, ReactNode[]][] = [
    [8, [aCommune ? <MaCommune key="c" /> : <CarteIdf key="idf" communes={communes} ouvrir={ouvrir} />, <DerniersScrutins key="s" />]],
    [4, [<RepereDuJour key="j" />, <Agenda key="a" />, <Raccourcis key="r" />]],
  ];
  const colonne = ([n, cartes]: [number, ReactNode[]]) => (
    <View key={n} testID={`colonnes-${n}`} style={{ flex: n, flexBasis: 0, minWidth: 0, gap: PAS * 6 }}>{cartes}</View>
  );
  return (
    <View testID="tableau-de-bord" style={{ gap: PAS * 6, marginTop: PAS * 8 }}>
      {large
        ? <View testID="rangee" style={{ flexDirection: "row", gap: PAS * 6, alignItems: "flex-start" }}>{colonnes.map(colonne)}</View>
        : colonnes.map(c => <View key={c[0]} testID="rangee">{colonne(c)}</View>)}
    </View>
  );
}
