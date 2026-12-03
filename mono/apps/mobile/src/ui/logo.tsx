/* LE LOGO DE REPÈRE : un repère, c'est une cible et un point d'ancrage. Un anneau, un
 * anneau intermédiaire, un point au centre. Aucune image, aucune bibliothèque : des vues.
 *
 * Pas de dégradé bleu-rouge : il rappellerait le drapeau. Pas de couleur d'accent non plus :
 * la palette n'en a pas, et les cinq couleurs d'échelon portent un sens (invariant 7).
 * L'anneau intermédiaire est donc gris (sourd), et le point suit l'encre.
 *
 * Variantes : « clair » (pour fond clair), « sombre » (pour fond sombre), « mono » (une seule
 * couleur, celle du thème courant, sans anneau intermédiaire). Une carte de partage passe
 * sa propre palette (c), pour rester identique quel que soit le thème du téléphone. */
import { View } from "react-native";
import { ANNEAU_LOGO_PAR_MODE, NEUTRES_PAR_MODE, type Mode } from "../lib/palette";
import { couleurs } from "../lib/theme";

export type Teinte = { encre: string; sourd?: string };
export type VarianteLogo = Mode | "mono" | "theme";

export function Logo({ size = 48, variant = "theme", c }: { size?: number; variant?: VarianteLogo; c?: Teinte }) {
  /* UNE SEULE SOURCE (porteur, 03/12/2026) : sans teinte imposée, le logo prend les couleurs du thème ACTIF — encre
     pour le contour et le point, anneauLogo (Zinc-400 en sombre, Zinc-500 en clair) pour l'anneau. « mono » perdait
     l'anneau (bienvenue, à propos) : il ne l'enlève plus. Une variante de mode n'est gardée que sur un fond qui ne
     suit pas le thème (écran de démarrage, toujours sombre) ; « c » sert aux cartes de partage (palette fixe). */
  const t: Teinte = c ?? (variant === "sombre" || variant === "clair"
    ? { encre: NEUTRES_PAR_MODE[variant].encre, sourd: ANNEAU_LOGO_PAR_MODE[variant] }
    : { encre: couleurs.encre, sourd: couleurs.anneauLogo });
  const anneau = Math.max(2, Math.round(size * 0.075));
  const point = Math.round(size * 0.2);
  const intermediaire = Math.round(size * 0.56);
  const dot = <View style={{ width: point, height: point, borderRadius: point / 2, backgroundColor: t.encre }} />;
  /* Mise en page en flux (flexbox imbriquée), sans position absolue : le logo
     se place comme n'importe quel bloc, dans un en-tête comme dans une capture. */
  return (
    <View accessible={false} importantForAccessibility="no" style={{
      width: size, height: size, borderRadius: size / 2, borderWidth: anneau, borderColor: t.encre,
      alignItems: "center", justifyContent: "center",
    }}>
      {t.sourd ? (
        <View testID="logo-anneau" style={{
          width: intermediaire, height: intermediaire, borderRadius: intermediaire / 2,
          borderWidth: Math.max(1, Math.round(size * 0.05)), borderColor: t.sourd,
          alignItems: "center", justifyContent: "center",
        }}>{dot}</View>
      ) : dot}
    </View>
  );
}
