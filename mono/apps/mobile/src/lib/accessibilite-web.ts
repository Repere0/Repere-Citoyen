/* L'ACCESSIBILITÉ DU WEB, EN UNE FEUILLE (porteur, 24/12/2026, P0 ; WCAG 2.2). Posée une fois au démarrage ; la couleur suit le
 * thème par une variable. Sans document (natif, test unitaire) : rien.
 *   - focus visible : 2 px pleins, décalés de 2 px, blancs en sombre et noirs en clair (mesuré avant : l'anneau du navigateur,
 *     1 px, sur les 25 écrans) ;
 *   - focus jamais caché : le conteneur qui défile garde une marge sous l'en-tête et au-dessus de la barre d'onglets ;
 *   - moins de mouvement (transition coupée, jamais raccourcie : 1 ms sur tout faisait transiter l'anneau lui-même), demandé au système OU dans Confort de lecture : les feuilles ne glissent plus, les listes ne défilent plus en douceur ;
 *   - couleurs forcées (contraste élevé de Windows) : ce qui code un fait garde sa teinte, ce qui se touche garde un bord ;
 *   - 320 px de large, soit 400 % de zoom : un champ de saisie rétrécit au lieu de pousser la page. */
const HAUT = 72, BARRE = 104;
export const REGLES_ACCESSIBILITE = [
  ":focus-visible{outline:2px solid var(--focus,currentColor)!important;outline-offset:2px!important}",
  /* Un champ avec sa loupe (accueil, recherche) : l'anneau entoure la barre entière, jamais le champ seul, qui laissait la loupe
     dehors (Safari, porteur, 12/11/2026). */
  "[data-champ] input:focus-visible{outline:none!important}",
  "[data-champ]:focus-within{outline:2px solid var(--focus,currentColor);outline-offset:2px}",
  /* Le conteneur que « Aller au contenu » reçoit n'est pas une commande : pas d'anneau autour de toute la page. */
  'main:focus-visible,[role="main"]:focus-visible{outline:none!important}',
  `main,[role="main"],[data-defilement]{scroll-padding:${HAUT}px 0 ${BARRE}px}`,
  "input,textarea{min-width:0}",
  '@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:1ms!important;animation-iteration-count:1!important;transition:none!important;scroll-behavior:auto!important}}',
  'html[data-mouvement="reduit"] *{animation-duration:1ms!important;animation-iteration-count:1!important;transition:none!important;scroll-behavior:auto!important}',
  '@media (forced-colors:active){[role="img"],[role="img"] *,[data-couleur]{forced-color-adjust:none}[role="button"],[role="tab"],[role="switch"],[role="radio"],[role="checkbox"]{border:1px solid ButtonBorder!important}[aria-selected="true"],[aria-pressed="true"],[aria-checked="true"]{outline:2px solid Highlight}:focus-visible{outline-color:Highlight!important}}',
].join("\n");

export function poserAccessibiliteWeb({ focus, reduit }: { focus: string; reduit: boolean }): void {
  if (typeof document === "undefined") return;
  if (!document.getElementById("repere-accessibilite")) {
    const el = document.createElement("style");
    el.id = "repere-accessibilite"; el.textContent = REGLES_ACCESSIBILITE;
    document.head.appendChild(el);
  }
  document.documentElement.style.setProperty("--focus", focus);
  if (reduit) document.documentElement.dataset.mouvement = "reduit"; else delete document.documentElement.dataset.mouvement;
}

/* « Plus de contraste » demandé au système : même effet que le réglage de Confort de lecture, sans rien écrire. */
export const contrasteDemande = (): boolean => typeof matchMedia === "function" && matchMedia("(prefers-contrast: more)").matches;
