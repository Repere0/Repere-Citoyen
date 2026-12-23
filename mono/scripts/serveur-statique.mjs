/* Serveur statique minimal pour previsualiser apps/web/dist comme en
 * production. (Avant le 01/12/2026, vite.config.js envoyait /data vers un serveur
 * de developpement, mono/apps/api, supprime depuis : `vite dev` sert data/ lui-meme.)
 *
 * Usage : node scripts/serveur-statique.mjs [dossier] [port]
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fichierServi } from "./chemin-servi.mjs";

const DIST = path.resolve(process.argv[2] || "apps/web/dist");
const PORT = Number(process.argv[3] || 4174);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml",
};

const serveur = http.createServer((req, rep) => {
  /* Une adresse d'écran ouvre sa page si elle existe (/finances : finances.html), sinon l'application, comme en production ; une adresse hors du dossier aussi, sans jamais le quitter. */
  const f = fichierServi(DIST, req.url) || fichierServi(DIST, `${req.url.split("?")[0].replace(/\/+$/, "")}.html`) || fichierServi(DIST, "/");
  if (!f) { rep.writeHead(404); return rep.end("introuvable"); }
  const corps = fs.readFileSync(f);
  rep.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream",
    "content-length": corps.length });
  rep.end(corps);
});
serveur.listen(PORT, "127.0.0.1", () => {
  console.log(`repere (statique, comme en production) : http://localhost:${PORT}`);
});
