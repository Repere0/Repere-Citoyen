/* « CONFIDENTIALITÉ » — 30/10/2026. Le même texte que docs/privacy-policy.md (version
 * du 01/12/2026, à valider par le porteur avant publication : décision C15). Ouvert depuis les réglages. Toute modification se fait dans les deux
 * fichiers à la fois. */
import { MARQUE_DEFILEMENT } from "../lib/defilement-ios";
import { useBasSur } from "../ui/page";
import { ScrollView, Text, View } from "react-native";
import { Stack } from "expo-router";
import { couleurs, PAS, TYPO } from "../lib/theme";
import { Volet, Volets } from "../ui/volet";
import { niveauTitre } from "../ui/titre";
import { LiensTextes } from "../ui/pied-de-page";
import { useTheme } from "../lib/themeChoix";

const Puce = ({ children }: { children: string }) => (
  <View style={{ flexDirection: "row", gap: PAS * 2 }}>
    <Text style={TYPO.note}>•</Text>
    <Text style={[TYPO.note, { flex: 1 }]}>{children}</Text>
  </View>
);

export default function Confidentialite() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const bas = useBasSur();
  return (
    <ScrollView role="main" {...MARQUE_DEFILEMENT} focusable style={{ flex: 1, backgroundColor: couleurs.sol }} contentContainerStyle={{ padding: PAS * 4, paddingBottom: bas, gap: PAS * 4, maxWidth: 880, width: "100%", alignSelf: "center" }}>
      <Stack.Screen options={{ title: "Confidentialité" }} />
      <Text style={TYPO.question} {...niveauTitre(1)}>Confidentialité</Text>
      <Text style={TYPO.corps}>Version du 29 décembre 2026.</Text>

      <Volets>
      <Volet carte ouvert titre="Ce que Repère ne fait pas">
        <Puce>Repère ne crée aucun compte. Aucune adresse e-mail, aucun numéro de téléphone, aucun nom de famille ne vous est demandé. Aucun prénom non plus : dans Réglages, « Choisir un prénom » permet d'en donner un si vous le souhaitez, et il ne quitte pas votre appareil.</Puce>
        <Puce>Repère n'utilise aucun traceur, aucun cookie publicitaire et aucun outil de mesure d'audience dans l'application.</Puce>
        <Puce>Repère ne vend, ne loue et ne partage aucune donnée. Repère n'envoie aucune notification.</Puce>
        <Puce>Repère fonctionne sans connexion après le premier chargement des données.</Puce>
      </Volet>

      <Volet carte titre="Ce qui est gardé sur votre appareil">
        <Puce>Deux réglages peuvent être gardés sur cet appareil, et seulement là : la commune que vous avez choisie (deux codes publics, sous la clé repere.departement, uniquement si vous répondez « Oui, retenir » à la question « Retenir [votre commune] sur cet appareil ? », posée juste après le choix ; « Pas maintenant » ne garde rien) et votre profil de lecture (sous la clé repere.profil) : vos réglages de lecture (taille, contraste, espacement, police, animations, daltonisme, images, mode clair ou sombre), les thèmes d'intérêt que vous avez choisis, les sujets d'alerte que vous avez choisis (affichés dans l'application, sans notification) et, seulement si vous en avez choisi, le jour de votre dernière visite (un jour, sans heure ni historique, à effacer dans Réglages), le prénom si vous en avez donné un, et le seul fait d'avoir répondu à la question du prénom (oui ou non), pour ne pas la reposer, et, seulement si vous commencez le parcours Présidentielle 2027, votre point d'entrée et les étapes vues (ni date, ni réponse, à effacer dans Réglages). Rien de ces réglages ni de la commune n'est envoyé : ils ne quittent jamais votre appareil.</Puce>
        <Puce>Dans Réglages, « Oublier [votre commune] sur cet appareil » efface la commune. Le profil de lecture s'efface en supprimant l'application, ou, sur le web, en effaçant les données du site.</Puce>
        <Puce>Les fichiers publics de Repère (élus, votes, comptes, calendrier) sont gardés dans le dossier de cache de l'application, pour fonctionner hors ligne. Ce sont des données publiques. Le système peut vider ce dossier à tout moment ; l'application les télécharge alors à nouveau.</Puce>
        <Puce>Supprimer l'application efface tout ce qu'elle a gardé sur votre appareil. Sur la version web, effacer les données du site dans les réglages du navigateur a le même effet.</Puce>
      </Volet>

      <Volet carte titre="Ce qui quitte votre appareil">
        <Puce>Pour afficher les données, l'application sur téléphone les télécharge depuis le serveur qui les publie, repere-enq.pages.dev (hébergement Cloudflare), comme l'application web. Depuis le 29 décembre 2026, l'application ne contacte plus Netlify, qui n'héberge plus que le site compagnon.</Puce>
        <Puce>Comme pour tout site web, ce serveur reçoit votre adresse IP (une information technique que Repère ne voit pas), la date de la demande et le type d'appareil ou de navigateur. Il peut consigner ces informations dans ses journaux techniques, selon sa propre politique.</Puce>
        <Puce>Les fichiers demandés sont découpés par département : le serveur voit quel département vous consultez. Il ne voit ni votre nom, ni votre commune exacte.</Puce>
        <Puce>Repère n'a pas accès à ces journaux, n'en fait aucun usage et ne les relie à aucun compte, puisqu'il n'y en a pas.</Puce>
        <Puce>La version web de l'application, et les données qu'elle lit, sont servies par Cloudflare (hébergement Cloudflare Pages) : sur le web, c'est le seul serveur contacté. Il reçoit les mêmes informations techniques que ci-dessus, dont votre adresse IP. Aucun réglage ni aucune commune n'est transmis.</Puce>
        <Puce>Quand vous ouvrez une source officielle, vous quittez Repère. Ce site applique sa propre politique.</Puce>
      </Volet>

      <Volet carte titre="Données concernant des élus">
        <Text style={TYPO.note}>Les données sur les élus, les votes et les comptes sont publiques. Repère les reprend avec leur source et leur date. Repère ne publie jamais le patrimoine d'un élu. Les photos d'élus viennent de Wikimedia Commons, sous licence libre, avec leur auteur et leur licence.</Text>
      </Volet>

      <Volet carte titre="Vos droits">
        <Text style={TYPO.note}>Repère ne détient aucune donnée qui vous concerne : il n'y a rien à demander, rectifier ou supprimer chez Repère. Pour effacer ce qui est gardé sur votre appareil, utilisez « Oublier » dans Réglages pour la commune, ou supprimez l'application (sur le web : effacez les données du site).</Text>
      </Volet>
      </Volets>
      <LiensTextes />
    </ScrollView>
  );
}
