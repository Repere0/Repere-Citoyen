/* LE LOGO DE REPÈRE : un repère, c'est une cible et un point d'ancrage. Un anneau, un
 * anneau intermédiaire, un point au centre. Aucune image, aucune bibliothèque : des vues.
 *
 * Pas de dégradé bleu-rouge : il rappellerait le drapeau. Pas de couleur d'accent non plus :
 * la palette n'en a pas, et les cinq couleurs d'échelon portent un sens (invariant 7).
 * Depuis le 08/12/2026, une seule couleur (« currentColor ») : celle du texte autour.
 *
 * Variantes : « clair » (pour fond clair), « sombre » (pour fond sombre), « mono » (une seule
 * couleur, celle du thème courant, sans anneau intermédiaire). Une carte de partage passe
 * sa propre palette (c), pour rester identique quel que soit le thème du téléphone. */
import { View } from "react-native";
import { NEUTRES_PAR_MODE, type Mode } from "../lib/palette";
import { couleurs } from "../lib/theme";

export type Teinte = { encre: string; sourd?: string };
export type VarianteLogo = Mode | "mono" | "theme";

export function Logo({ size = 48, variant = "theme", c, couleur, centre }: { size?: number; variant?: VarianteLogo; c?: Teinte; couleur?: string; centre?: string }) {
  /* « currentColor » (porteur, 08/12/2026 : « le logo est incohérent ») : UNE seule couleur pour le contour, l'anneau et
     le point, celle du texte autour — noire sur fond blanc, blanche sur fond noir. React Native n'hérite pas la couleur
     comme le CSS : on la passe (`couleur`), sinon c'est l'encre du thème actif, c'est-à-dire la couleur du texte de
     l'écran. L'anneau garde sa forme, à 55 % d'opacité de la même couleur, pour rester lisible comme un repère.
     « c » sert aux cartes de partage (palette fixe) ; « sombre »/« clair » aux fonds qui ne suivent pas le thème. */
  const encre = couleur ?? c?.encre ?? (variant === "sombre" || variant === "clair" ? NEUTRES_PAR_MODE[variant].encre : couleurs.encre);
  /* 09/12/2026 (porteur, « trop fin, trop timide ») : traits épaissis (contour 7,5 → 11 %, anneau 5 → 8 % à 70 %
     d'opacité, point 20 → 26 %). « centre » : la couleur du point seul ; la barre latérale de l'ordinateur y met
     l'ambre de l'ADR 0018 (une cible, un œil) ; partout ailleurs, le point garde la couleur du texte. */
  const anneau = Math.max(2, Math.round(size * 0.11));
  const point = Math.round(size * 0.26);
  const intermediaire = Math.round(size * 0.56);
  const dot = <View testID="logo-point" style={{ width: point, height: point, borderRadius: point / 2, backgroundColor: centre ?? encre }} />;
  /* Mise en page en flux (flexbox imbriquée), sans position absolue : le logo
     se place comme n'importe quel bloc, dans un en-tête comme dans une capture. */
  return (
    <View testID="logo" accessible={false} importantForAccessibility="no" style={{
      width: size, height: size, borderRadius: size / 2, borderWidth: anneau, borderColor: encre,
      alignItems: "center", justifyContent: "center",
    }}>
      <View testID="logo-anneau" style={{
        width: intermediaire, height: intermediaire, borderRadius: intermediaire / 2,
        borderWidth: Math.max(1, Math.round(size * 0.08)), borderColor: encre, opacity: 0.7,
        position: "absolute",
      }} />
      {dot}
    </View>
  );
}
