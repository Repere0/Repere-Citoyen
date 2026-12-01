/* EN-TETES DE SECURITE POUR NETLIFY (01/12/2026, mega-patch securite, lot D ; audit P1-3).
 *
 *   node mono/scripts/entetes-netlify.mjs <dist>
 *
 * repereapp.netlify.app sert l'ancien site (mono/apps/web) et les donnees que lit le telephone. Le depot n'y posait
 * AUCUN en-tete : ni CSP, ni interdiction d'etre mis dans un cadre. Ce script ecrit <dist>/_headers (format commun a
 * Netlify et Cloudflare Pages) avec le MEME bloc que Cloudflare (apps/mobile/scripts/cloudflare.mjs), deduit de
 * l'index.html construit (empreintes des scripts en ligne). Appele a la fin du build du site (apps/web/package.json),
 * donc publie par la collecte avec site_engendre. */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { entetesSecurite } from "../apps/mobile/scripts/cloudflare.mjs";

export function ecrireEntetesNetlify(dist) {
  const html = readFileSync(join(dist, "index.html"), "utf8");
  const texte = [
    ...entetesSecurite(html),
    "/sw.js", "  Cache-Control: no-cache, max-age=0, must-revalidate",
    "/assets/*", "  Cache-Control: public, max-age=31536000, immutable",
    "",
  ].join("\n");
  writeFileSync(join(dist, "_headers"), texte);
  return texte;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dist = process.argv[2];
  if (!dist) { console.error("usage : entetes-netlify.mjs <dist>"); process.exit(2); }
  ecrireEntetesNetlify(dist);
  console.log(`Netlify : ${join(dist, "_headers")} pose (CSP, cadres interdits, COOP, CORP)`);
}
