/* UNE PAGE IMPRIMÉE (porteur, 24/12/2026, P0) : fond blanc, texte noir, sans navigation ni champ ; en tête la date d'extraction, à la fin
 * les sources écrites en toutes lettres, avec leur date et leur adresse. L'application défile dans des cadres de la hauteur de
 * l'écran : sans ces règles, le navigateur n'imprimait qu'un écran, en sombre. Les dessins gardent leurs couleurs (elles codent
 * un fait, invariant 7). L'adresse imprimée est celle de l'écran, sans l'ancre : jamais une commune (invariant 2).
 * Juste avant l'impression, la page est marquée (cadres à dérouler, tout ce qui n'est pas le contenu) ; juste après, tout est retiré. */
import { dateFr } from "@repere/core";

export const REGLES_IMPRESSION = `@media print{
@page{margin:14mm}
html,body,[data-cadre]{position:static!important;display:block!important;width:auto!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;transform:none!important;opacity:1!important;margin:0!important}
/* La marge gardée sous la barre d'onglets n'a pas de sens sur le papier ; laissée, elle se mesurait elle-même sans fin. */
:is(main,[role="main"])>*{padding-bottom:0!important}
[data-hors],[data-cadre] :is(nav,input,textarea,[role="tablist"],[aria-label^="Partager"],[aria-label^="Copier le lien"]){display:none!important}
[data-cadre] *{animation:none!important;transition:none!important;color:black!important;box-shadow:none!important;text-shadow:none!important}
html,body,[data-cadre],[data-cadre] *:not([role="img"] *,[data-couleur]){background-color:white!important}
[role="img"],[role="img"] *,[data-couleur]{print-color-adjust:exact;-webkit-print-color-adjust:exact}
[data-testid^="mediane-"]{border-color:black!important;border-top-style:dashed!important}
[data-deroule]{overflow:visible!important;height:auto!important;max-height:none!important;flex:none!important}[data-deroule="rangee"]>*{flex-wrap:wrap!important;width:auto!important;min-width:0!important}
[data-carte],[role="img"],[role="row"],[data-papier] li{break-inside:avoid}
h1,h2,h3{break-after:avoid}
[data-papier]{font:12px/1.5 sans-serif;color:black;margin:12px 0}
[data-papier] li{overflow-wrap:anywhere}
}
@media screen{[data-papier]{display:none}}`;

const bloc = (balise: string, texte = "") => { const e = document.createElement(balise); e.textContent = texte; return e; };

export function preparerImpression(): void {
  rangerImpression();
  const main = [...document.querySelectorAll<HTMLElement>('main,[role="main"]')].find(e => e.getClientRects().length > 0 && !e.closest('[aria-hidden="true"]'));
  if (!main) return;
  for (let e: HTMLElement = main; e !== document.body && e.parentElement; e = e.parentElement) {
    e.dataset.cadre = "";
    for (const f of [...e.parentElement.children] as HTMLElement[]) if (f !== e && f.dataset) f.dataset.hors = "";
  }
  /* Une rangée qui défile de côté passe à la ligne : rien n'est coupé au bord du papier. */
  for (const e of main.querySelectorAll<HTMLElement>("*")) {
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === "auto") e.dataset.deroule = "rangee";
    else if (e.clientHeight > 100 && e.scrollHeight > e.clientHeight + 1 && e.scrollHeight < 1e6 /* pas les capteurs de taille du navigateur */ && getComputedStyle(e).overflowY === "auto") e.dataset.deroule = "panneau";
  }
  const jour = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const tete = bloc("p", `Repère. Page extraite le ${dateFr(jour)} : ${location.origin}${location.pathname}`);
  tete.dataset.papier = ""; document.body.prepend(tete);
  const sources = [...new Set([...main.querySelectorAll<HTMLElement>("[data-source]")].map(e => e.dataset.source || ""))].filter(Boolean);
  if (!sources.length) return;
  const pied = bloc("div"), liste = bloc("ul"); pied.dataset.papier = "";
  liste.append(...sources.map(s => bloc("li", s))); pied.append(bloc("strong", "Sources"), liste); document.body.append(pied);
}
export function rangerImpression(): void {
  document.querySelectorAll("[data-papier]").forEach(e => e.remove());
  document.querySelectorAll<HTMLElement>("[data-cadre],[data-hors],[data-deroule]").forEach(e => { delete e.dataset.cadre; delete e.dataset.hors; delete e.dataset.deroule; });
}

export function poserImpressionWeb(): void {
  if (typeof document === "undefined" || document.getElementById("repere-impression")) return;
  const el = bloc("style", REGLES_IMPRESSION); el.id = "repere-impression";
  document.head.appendChild(el);
  window.addEventListener("beforeprint", preparerImpression);
  window.addEventListener("afterprint", rangerImpression);
}
