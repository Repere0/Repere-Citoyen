/* LE MODE BUREAU (dashboard desktop, porteur, 25/11/2026). Au-dessus de 1024 px de large, sur le web
 * (et, depuis le 08/12/2026, sur une tablette native en paysage) : barre de navigation en haut (barre latérale à gauche jusqu'au 10/12/2026) au lieu de la barre d'onglets en bas, et tableau de bord sur l'accueil. En dessous,
 * l'application mobile est inchangée. Les deux seuils reprennent ceux de Tailwind (lg 1024, xl 1280) ; le porteur a
 * choisi de garder theme.ts plutôt que Tailwind (25/11/2026). */
import { Platform, useWindowDimensions } from "react-native";
import { VOILE_SURVOL } from "./palette";

export const LG = 1024, XL = 1280;
/* La barre latérale (240 px, 26/11/2026) a laissé la place à une barre en haut le 10/12/2026 (ui/bureau/barre-laterale.tsx). */
/* La grille du tableau de bord (12 colonnes, 8 + 4) : ui/bureau/tableau-de-bord.tsx. */

/* Bench du 08/12/2026 (porteur) : une tablette native en paysage (1 024 dp et plus) prend la version ordinateur, au
   même seuil lg : barre latérale, tableau de bord, et le même rendu (clair de l'ordinateur, accent de l'ADR 0018). */
export const estBureau = (largeur: number, _os?: string) => largeur >= LG;

/* LA TABLETTE (bench du 08/12/2026, Claire sur Pixel Tablet) : de 700 px jusqu'au mode bureau, l'interface du téléphone,
   mais le contenu prend la largeur (plus de colonne de 640 px au milieu de deux bandes vides). */
export const estTablette = (largeur: number, os: string = Platform.OS) => !estBureau(largeur, os) && largeur >= 700;
export const LARGEUR_TABLETTE = 1000;

export function useBureau(): { bureau: boolean; large: boolean; tablette: boolean } {
  const { width } = useWindowDimensions();
  return { bureau: estBureau(width), large: estBureau(width) && width >= XL, tablette: estTablette(width) };
}

/* Transitions douces au survol (150 ms, porteur 03/12/2026 ; 200 ms avant), sur le web seulement ; ailleurs, rien. */
export const TRANSITION: object = Platform.OS === "web"
  ? { transitionProperty: "background-color, border-color, color, opacity, transform, box-shadow", transitionDuration: "150ms", transitionTimingFunction: "ease-out" }
  : {};

/* LES PAGES DE DÉTAIL SUR ORDINATEUR (porteur, 25/11/2026) : deux colonnes de lecture, comme une page de magazine.
   Le contenu coule de haut en bas dans la première colonne, puis dans la seconde : l'ordre de lecture ne change pas,
   et aucun bloc n'est coupé entre deux colonnes. Le style est posé une fois, par une feuille du navigateur. */
export function poserStylesBureau() {
  if (Platform.OS !== "web" || typeof document === "undefined" || document.getElementById("repere-bureau")) return;
  const el = document.createElement("style");
  el.id = "repere-bureau";
  el.textContent = [
    '[data-bureau-colonnes="1"]{display:block!important;column-count:2;column-gap:56px}',
    /* Textes en bloc (26/11/2026) : sans flex autour, react-native-web rend un texte (dir="auto") « en ligne » ; deux
       paragraphes qui se suivaient se collaient (« …l'association.Repère ne collecte… », Soutenir à 1440 px). Seuls
       les textes : un display:block sur une rangée en flex la casserait. */
    '[data-bureau-colonnes="1"]>*{break-inside:avoid;margin-bottom:24px}',
    '[data-bureau-colonnes="1"]>[dir="auto"]{display:block}',
  ].join("\n");
  document.head.appendChild(el);
}

/* MICRO-INTERACTIONS (polish, porteur, 25/11/2026) : sur le web, tout ce qui se touche (bouton, lien, onglet, case,
   interrupteur) change de fond, de filet ou d'opacité en 200 ms, au lieu de sauter. Rien si le lecteur a demandé
   moins de mouvement (préférence du système). */
export function poserStylesWeb() {
  if (Platform.OS !== "web" || typeof document === "undefined" || document.getElementById("repere-transitions")) return;
  const el = document.createElement("style");
  el.id = "repere-transitions";
  const R = ['[role="button"]', '[role="link"]', '[role="tab"]', '[role="switch"]', '[role="radio"]', '[role="checkbox"]'];
  const actifs = R.map(r => r + ':not([aria-disabled="true"])');
  el.textContent = [
    `@media (prefers-reduced-motion: no-preference){${R.join(",")}{transition:background-color 200ms ease-out,border-color 200ms ease-out,opacity 200ms ease-out,transform 200ms ease-out,box-shadow 200ms ease-out}}`,
    /* SURVOL À LA SOURIS (porteur, 03/12/2026, décision 4) : main et fond un ton plus marqué, en 150 ms. Le voile est
       une ombre intérieure grise translucide : elle s'ajoute à la couleur de chaque élément, dans les deux thèmes, sans
       l'écraser, et elle s'anime (un dégradé ne s'anime pas). Limite : au survol, elle remplace l'ombre portée des
       rares éléments qui en ont une. Couleur : palette.ts. Seulement avec une souris (hover + pointer fine) : jamais sur un téléphone. */
    `@media (hover:hover) and (pointer:fine){${actifs.join(",")}{cursor:pointer}${actifs.map(a => a + ":hover").join(",")}{box-shadow:inset 0 0 0 100vmax ${VOILE_SURVOL}}}`,
    `@media (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){${actifs.join(",")}{transition-property:background-color,border-color,color,opacity,transform,box-shadow;transition-duration:150ms;transition-timing-function:ease-out}}`,
    /* LES CARTES DU BUREAU (porteur, 03/12/2026, décisions 4 et 6) : ombre et, au survol, levée de 2 px et filet
       ambre. Les valeurs suivent le thème par des variables CSS (--ombre-carte, --accent), posées par _layout.tsx. */
    `@media (min-width:1024px){[data-carte]{box-shadow:var(--ombre-carte)}}`,
    `@media (min-width:1024px) and (hover:hover) and (pointer:fine){[data-carte][data-survol]:hover{transform:translateY(-2px);box-shadow:var(--ombre-carte),0 0 0 1px var(--accent)}}`,
  ].join("\n");
  document.head.appendChild(el);
}

/* FONDU ENTRE ÉCRANS SUR LE WEB (porteur, 26/11/2026 : « transitions douces sur les changements d'écran »).
   Sur téléphone, la pile native glisse déjà (iOS, Android) et les onglets ont leur fondu (animation: "fade").
   Sur le web, la pile ne s'anime pas : un écran remplaçait l'autre d'un coup. On fond le contenu en 200 ms
   quand on entre dans un écran de la pile ou qu'on en sort ; pas entre deux onglets (ils ont déjà le leur).
   Jamais si le lecteur a demandé moins de mouvement (système ou Confort de lecture). */
export const ONGLETS = new Set(["/", "/qui-decide", "/chez-vous", "/finances", "/a-venir"]);
export function doitFondre(avant: string | null, apres: string): boolean {
  if (!avant || avant === apres) return false;
  return !(ONGLETS.has(avant) && ONGLETS.has(apres));
}
export function fondreEcran(avant: string | null, apres: string, reduit: boolean) {
  if (Platform.OS !== "web" || typeof document === "undefined" || reduit || !doitFondre(avant, apres)) return;
  if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const pile = document.querySelector('[data-testid="pile"]') as (HTMLElement & { animate?: (k: object[], o: object) => unknown }) | null;
  pile?.animate?.([{ opacity: 0.35 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
}

/* Marques web des cartes du bureau (03/12/2026) : « carte » = ombre ; « survol » = levée de 2 px et filet ambre.
   Attributs data- (react-native-web) lus par la feuille de style de poserStylesWeb ; rien sur téléphone natif. */
export const CARTE: object = Platform.OS === "web" ? { dataSet: { carte: "" } } : {};
export const CARTE_SURVOL: object = Platform.OS === "web" ? { dataSet: { carte: "", survol: "" } } : {};
