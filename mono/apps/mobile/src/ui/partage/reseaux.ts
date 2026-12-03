/* LES RÉSEAUX DE LA FEUILLE DE PARTAGE (porteur, 03/12/2026, hotfix partage V1.2).
 *
 * - « lien » : X et WhatsApp acceptent un lien de partage direct (liensDePartage, @repere/core) : texte et adresse.
 * - « story » : Instagram, TikTok et Snapchat n'acceptent rien de pré-rempli depuis le web. L'image passe par la
 *   feuille de partage du téléphone (le lecteur y choisit l'application) ; sans elle (ordinateur), elle est
 *   enregistrée et l'écran dit d'ouvrir l'application.
 * - « natif » : la feuille de partage de l'appareil, telle quelle.
 * Icônes de marque monochromes (Ionicons, déjà installé) : la couleur de l'interface, jamais celle des marques. */
import type Ionicons from "@expo/vector-icons/Ionicons";

export type Reseau = { cle: string; nom: string; icone: keyof typeof Ionicons.glyphMap; mode: "story" | "lien" | "natif" };

export const RESEAUX: readonly Reseau[] = [
  { cle: "instagram", nom: "Instagram", icone: "logo-instagram", mode: "story" },
  { cle: "tiktok", nom: "TikTok", icone: "logo-tiktok", mode: "story" },
  { cle: "snapchat", nom: "Snapchat", icone: "logo-snapchat", mode: "story" },
  { cle: "x", nom: "X", icone: "logo-x", mode: "lien" },
  { cle: "whatsapp", nom: "WhatsApp", icone: "logo-whatsapp", mode: "lien" },
  { cle: "autres", nom: "Autres", icone: "ellipsis-horizontal", mode: "natif" },
];

/* Ce que l'écran dit quand l'image a été enregistrée au lieu d'être remise à l'application. */
export const messageStory = (nom: string) => `Image enregistrée ! Ouvrez ${nom} pour la partager en story.`;
