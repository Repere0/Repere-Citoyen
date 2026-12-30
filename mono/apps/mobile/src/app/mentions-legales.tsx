/* « MENTIONS LÉGALES » — 17/11/2026 (sprint « stores »). Le même texte que docs/mentions-legales.md. Ouvert depuis
 * les réglages. Toute modification se fait dans les deux fichiers à la fois.
 * Cadre : loi n° 2004-575 du 21 juin 2004 (LCEN), article 1-1. Un éditeur personne physique qui agit à titre non
 * professionnel peut ne pas publier son identité, s'il l'a communiquée à l'hébergeur et si le nom, l'adresse et le
 * téléphone de l'hébergeur sont publiés (art. 1-1, II). Ce choix revient au porteur : voir docs/mentions-legales.md. */
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { useBasSur } from "../ui/page";
import { ScrollView, Text } from "react-native";
import { Stack } from "expo-router";
import { couleurs, PAS, TYPO } from "../lib/theme";
import { Carte, LienSortant } from "../lib/composants";
import { niveauTitre } from "../ui/titre";
import { LiensTextes } from "../ui/pied-de-page";
import { useTheme } from "../lib/themeChoix";


const CONTACT = "repere0@protonmail.com";

/* Les hébergeurs (relevé le 17/11/2026, sources dans docs/mentions-legales.md). 23/11/2026 (audit C7) : l'application
   web lit ses données sur son propre hôte (connect-src 'self', /data), donc Cloudflare ; depuis le 29/12/2026, le téléphone aussi
   (lib/donnees.ts, PRODUCTION). Netlify ne sert plus que le site compagnon. Cloudflare : ses conditions publiées.
   Netlify : adresse de son contrat-cadre, téléphone relevé sur une page de mentions d'un autre site.
   23/11/2026 (porteur) : Vercel retiré, plus rien n'y est servi. */
const HEBERGEURS = [
  { role: "Application, sur le web et sur téléphone, et données qu'elle lit", nom: "Cloudflare, Inc.", adresse: "101 Townsend Street, San Francisco, CA 94107, États-Unis", tel: "+1 650 319 8930" },
  { role: "Site web compagnon", nom: "Netlify, Inc.", adresse: "101 2nd Street, suite 575, San Francisco, CA 94105, États-Unis", tel: "+1 415 691 1573" },
];

export default function MentionsLegales() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const bas = useBasSur();
  return (
    <ScrollView role="main" {...MARQUE_DEFILEMENT} focusable style={{ flex: 1, backgroundColor: couleurs.sol }} contentContainerStyle={{ padding: PAS * 4, paddingBottom: bas, gap: PAS * 4, maxWidth: 880, width: "100%", alignSelf: "center" }}>
      <Stack.Screen options={{ title: "Mentions légales" }} />
      <Text style={TYPO.question} {...niveauTitre(1)}>Mentions légales</Text>
      <Text style={TYPO.corps}>Version du 29/12/2026.</Text>

      <Carte titre="Éditeur">
        <Text style={TYPO.note}>L'équipe Repère, projet citoyen indépendant. Application d'information civique, gratuite et sans publicité, éditée à titre non professionnel par une personne physique, qui a communiqué son identité à l'hébergeur (loi du 21 juin 2004, article 1-1, II).</Text>
        <Text style={TYPO.note}>Contact : {CONTACT}. Cette adresse est temporaire. Une adresse dédiée est prévue en janvier 2027.</Text>
      </Carte>

      <Carte titre="Hébergement">
        {HEBERGEURS.map(h => (
          <Text key={h.nom} style={TYPO.note}>{h.role} : {h.nom}, {h.adresse}{h.tel ? `, téléphone ${h.tel}` : ""}.</Text>
        ))}
      </Carte>

      <Carte titre="Les données affichées">
        <Text style={TYPO.note}>Les chiffres, les votes et les informations sur les élus viennent de sources publiques. Chacun porte, à l'écran, son producteur, sa licence et sa date. Repère ne les modifie pas ; un calcul de Repère est annoncé comme tel.</Text>
        <Text style={TYPO.note}>Les photos d'élus viennent de Wikimedia Commons, sous licence libre, avec le nom de leur auteur et leur licence sous chaque photo.</Text>
        <Text style={TYPO.note}>Une erreur ? Chaque écran propose de la signaler, ou écrivez à {CONTACT}.</Text>
      </Carte>

      <Carte titre="Code source">
        <Text style={TYPO.note}>Le code de Repère est publié sous licence AGPL-3.0.</Text>
        <LienSortant url="https://github.com/Repere0/repere-citoyen" texte="Le dépôt du code" />
      </Carte>

      <Carte titre="Licence des textes et des données">
        <Text style={TYPO.note}>Textes éditoriaux : CC BY-SA 4.0 (attribution + partage à l'identique). Données : leur licence d'origine, indiquée sur chaque source.</Text>
        <Text style={TYPO.note}>Les textes éditoriaux sont ceux que Repère a écrits : le Manifeste, Nos refus, Neutralité 2027, les définitions du dictionnaire et les textes des pages. Un texte repris ailleurs garde sa propre licence.</Text>
        <LienSortant url="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" texte="La licence CC BY-SA 4.0" />
      </Carte>

      <Carte titre="Vos données">
        <Text style={TYPO.note}>Repère ne crée aucun compte et ne détient aucune donnée qui vous concerne. Le détail est dans la page « Confidentialité ».</Text>
      </Carte>
      <LiensTextes />
    </ScrollView>
  );
}
