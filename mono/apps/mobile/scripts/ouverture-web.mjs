/* L'OUVERTURE SUR LE WEB (23/12/2026, porteur : « afficher Vos élus plus tôt (…) ou squelette », tickets 212).
 *
 * MESURÉ AVANT, téléphone lent (1,6 Mbit/s, 150 ms, processeur bridé par 4) : page BLANCHE pendant 4,6 s, « Vos élus » à
 * 5,7 s. index.html était vide : JavaScript, puis polices, puis code de l'écran, puis données, l'un après l'autre.
 * Trois ajouts dans index.html, au build, sans serveur (invariant 1) :
 *   1. l'écran d'ouverture (logo et phrase de Repère), écrit dans la page, retiré quand l'application est dessinée ;
 *   2. polices et code de l'écran demandés dès que le code principal est arrivé, sans attendre qu'il les réclame ;
 *   3. données lues en avance (`globalThis.repereAvance`), consommées une fois par packages/data-utils/src/client.js, qui
 *      garde ses contrôles (empreintes, délais, copie de secours).
 * Invariant 2 : l'adresse ne porte que le DÉPARTEMENT, comme aujourd'hui. Le script LIT la commune retenue, n'écrit rien.
 * Le script est le même sur toutes les pages : une seule empreinte dans la politique de contenu (cloudflare.mjs). */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { routes } from "./cloudflare.mjs";
import { adresseCommunesBeta, adresseDepartement, adresseDeputes, adresseIndex } from "../../../packages/data-utils/src/client.js";

/* Rien n'est recopié : la clé vient de src/lib/memoire.ts, les adresses de la seule fabrique du produit (client.js). Le script
   écrit reçoit l'adresse d'un département de référence, dont il remplace le code. */
const CLE = (readFileSync(new URL("../src/lib/memoire.ts", import.meta.url), "utf8").match(/export const CLE = "([a-z.]+)";/) || [])[1];
const [AVANT_DEP, APRES_DEP] = adresseDepartement("77").split("77");
const EMPREINTES = adresseIndex().replace("index.json", "empreintes.json");

function lister(d, base = d) {
  return readdirSync(d).flatMap(n => { const f = join(d, n); return statSync(f).isDirectory() ? lister(f, base) : ["/" + relative(base, f).split(sep).join("/")]; });
}

/* « /outils » -> son fichier de code. Deux fichiers de même nom : on ne devine pas, l'écran garde l'ancien chemin. */
export function codesDesEcrans(fichiers, ecrans) {
  const par = new Map();
  for (const f of fichiers) { const m = f.match(/\/web\/(.+)-[0-9a-f]{32}\.js$/); if (m) par.set(m[1], [...(par.get(m[1]) || []), f]); }
  const out = {};
  for (const e of ["/", ...ecrans]) { const l = par.get(e === "/" ? "index" : e.split("/").pop()); if (l?.length === 1) out[e] = l[0]; }
  return { ecrans: out, coquilles: par.get("_layout") || [] };
}

/* Écrit dans la page, donc en JavaScript simple. Toute erreur est muette : l'application charge alors comme avant.
 * L'ORDRE COMPTE (mesuré le 23/12/2026) : tout demander d'un coup retardait le code de 1,4 s. Le gros code passe seul ; dès
 * qu'il est ARRIVÉ, pendant que le téléphone l'exécute, partent les polices, le code de l'écran et les données. */
export function scriptOuverture({ principal, coquilles, polices, ecrans }) {
  return `(function(){try{var E=${JSON.stringify(ecrans)},p=location.pathname.replace(/\\/+$/,"")||"/",h=document.head,fait=false;`
    + `function lien(u,t){var l=document.createElement("link");l.rel="preload";l.as=t;if(t==="font"){l.type="font/woff2";l.crossOrigin="anonymous"}l.href=u;h.appendChild(l);return l}`
    + `function suite(){if(fait)return;fait=true;${JSON.stringify(coquilles)}.concat(E[p]||[]).forEach(function(u){lien(u,"script")});${JSON.stringify(polices)}.forEach(function(u){lien(u,"font")});`
    + `var CLE=${JSON.stringify(CLE)},c=null;try{c=JSON.parse(localStorage.getItem(CLE)||"null")}catch(e){}`
    + `var d=c&&typeof c.d==="string"&&/^(\\d{2,3}|2[AB])$/.test(c.d)?c.d:null,u=[${JSON.stringify(adresseIndex())}];`
    + `if(p==="/"||d)u.push(${JSON.stringify(adresseCommunesBeta())},${JSON.stringify(EMPREINTES)});`
    + `if(d)u.push(${JSON.stringify(adresseDeputes())},${JSON.stringify(AVANT_DEP)}+d+${JSON.stringify(APRES_DEP)});`
    + `var a=globalThis.repereAvance={};u.forEach(function(x){a[x]=fetch(x,{credentials:"omit",cache:"no-cache"});a[x].catch(function(){})})}`
    + `var g=lien(${JSON.stringify(principal)},"script");g.addEventListener("load",suite);g.addEventListener("error",suite)}catch(e){}})();`;
}

/* Les neutres du sombre (src/lib/palette.ts, tests/ouverture.test.mjs compare) : le fond de l'écran de démarrage depuis le 13/11/2026. */
export const TEINTES = { sol: "#09090B", encre: "#FAFAFA", sourd: "#A1A1AA" };
const STYLE = `<style id="style-ouverture">#ouverture{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;padding:24px;background:${TEINTES.sol};color:${TEINTES.encre};font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center;transition:opacity .2s}#ouverture.part{opacity:0;pointer-events:none}#root:has(~#ouverture:not(.part)){visibility:hidden}`
  + `#ouverture p{margin:0;max-width:640px;font-size:40px;line-height:44px;letter-spacing:-.8px;font-weight:700}#ouverture .lent{max-width:300px;font-size:16px;line-height:24px;font-weight:400;color:${TEINTES.sourd};visibility:hidden;animation:repere-lent 0s 12s forwards}@keyframes repere-lent{to{visibility:visible}}</style>`;
const ECRAN = `<div id="ouverture"><svg width="96" height="96" viewBox="0 0 96 96" fill="none" aria-hidden="true"><circle cx="48" cy="48" r="42.5" stroke="${TEINTES.encre}" stroke-width="11"/><circle cx="48" cy="48" r="23" stroke="${TEINTES.encre}" stroke-width="8" opacity=".7"/><circle cx="48" cy="48" r="12.5" fill="${TEINTES.encre}"/></svg>`
  + `<p>La vie publique, près de chez vous.</p><p class="lent">Le chargement est plus long que prévu. Vérifiez votre connexion, puis rechargez la page.</p></div>`;

export function ouvrirVite(html, { fichiers, ecrans }) {
  if (html.includes('id="ouverture"')) return html;
  const c = codesDesEcrans(fichiers, ecrans);
  const polices = fichiers.filter(f => /\/Inter_(400Regular|500Medium|600SemiBold|700Bold)\.[^/]*\.woff2$/.test(f));
  if (!CLE) throw new Error("ouverture web : clé introuvable dans src/lib/memoire.ts");
  const principal = (html.match(/src="(\/_expo\/static\/js\/web\/entry-[0-9a-f]+\.js)"/) || [])[1];
  if (!principal) throw new Error("ouverture web : code principal introuvable dans index.html");
  const sortie = html.replace("</head>", () => `  ${STYLE}\n    <script>${scriptOuverture({ principal, coquilles: c.coquilles.map(encodeURI), polices: polices.map(encodeURI), ecrans: c.ecrans })}</script>\n  </head>`)
    /* Sans JavaScript, l'écran d'ouverture s'efface devant le message. */
    .replace("<noscript>", "<noscript><style>#ouverture{display:none!important}</style>")
    .replace('<div id="root"></div>', () => `<div id="root"></div>\n    ${ECRAN}`);
  if (!sortie.includes('id="ouverture"') || polices.length !== 4 || !c.ecrans["/"]) throw new Error(`ouverture web incomplète : ${polices.length} police(s) sur 4, accueil ${c.ecrans["/"] || "introuvable"}`);
  return sortie;
}

export const ouvrirViteDepuis = (html, dossierApp, dist) => ouvrirVite(html, { fichiers: [...lister(join(dist, "_expo"), dist), ...lister(join(dist, "assets"), dist)], ecrans: routes(dossierApp) });
