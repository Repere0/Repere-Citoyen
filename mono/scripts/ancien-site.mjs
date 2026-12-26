#!/usr/bin/env node
/* L'ANCIEN SITE DEVIENT UNE ADRESSE DE DONNÉES (porteur, 26/12/2026) : il montrait encore des faits choisis à la main, ce que la charte refuse.
 *
 *   node mono/scripts/ancien-site.mjs <site_engendre>
 *
 * repereapp.netlify.app garde /data/, que lisent la construction Cloudflare, l'application sur téléphone et la collecte elle-même. Toute autre adresse
 * mène au site actuel (301). Le code de l'ancien site n'est plus publié ; il reste construit et éprouvé dans le dépôt.
 *
 *   /data/<fichier présent>   servi tel quel : sans « ! », Netlify sert un fichier existant avant toute règle
 *   /data/<fichier absent>    404, jamais une redirection : la chaîne distingue « absent » de « présent » par ce code
 *   /sw.js                    un service worker qui s'efface. Sans lui, un ancien visiteur garderait l'ancien site dans son navigateur, pour toujours
 *   /robots.txt               les données sont lisibles par tous, robots compris
 *   tout le reste             301 vers la même adresse du site actuel (ce qui suit le « # » est gardé par le navigateur) */
import { existsSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const SITE_ACTUEL = "https://repere-enq.pages.dev";
const GARDES = new Set(["data", "_headers"]);

const swQuiSEfface = cible => `/* Ancien site de Repère : ce service worker efface ses caches, se retire, et renvoie au site actuel. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith("repere-")) await caches.delete(n);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: "window", includeUncontrolled: true })) c.navigate("${cible}/").catch(() => {});
})()));
`;

/* `cible` ne change que dans les tests, qui servent un faux site actuel. */
export function reduireAncienSite(dossier, cible = SITE_ACTUEL) {
  if (!existsSync(join(dossier, "data", "index.json"))) throw new Error(`${dossier} : data/index.json absent, rien n'est réduit`);
  for (const n of readdirSync(dossier)) if (!GARDES.has(n)) rmSync(join(dossier, n), { recursive: true, force: true });
  writeFileSync(join(dossier, "sw.js"), swQuiSEfface(cible));
  /* Les données restent lisibles par un robot poli. Sans ce fichier, /robots.txt mènerait à celui de l'application (constaté le 26/12/2026). */
  writeFileSync(join(dossier, "robots.txt"), "User-agent: *\nAllow: /data/\n");
  writeFileSync(join(dossier, "404.html"), `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Fichier absent</title><p>Ce fichier n'existe pas. <a href="${cible}/">Ouvrir Repère</a></p></html>\n`);
  writeFileSync(join(dossier, "_redirects"), `/data/*  /404.html  404\n/*  ${cible}/:splat  301\n`);
  return readdirSync(dossier).sort();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (!process.argv[2]) { console.error("usage : ancien-site.mjs <site_engendre>"); process.exit(2); }
  console.log("ancien site : " + reduireAncienSite(process.argv[2]).join(", ") + ` ; le reste mène à ${SITE_ACTUEL}`);
}
