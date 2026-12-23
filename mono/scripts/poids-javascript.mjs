#!/usr/bin/env node
/* LE JAVASCRIPT DU PREMIER CHARGEMENT, TEL QUE LA PRODUCTION LE SERT (porteur, 23/12/2026 : « surveillance sans cible »).
 * Lit la page publique, puis chaque script qu'elle charge d'office : octets reçus, octets décompressés, compression annoncée.
 * Aucune cible, aucun blocage : la page injoignable s'écrit « non mesuré ». Le code propre à chaque écran s'ajoute ensuite et
 * n'est pas compté ici. Usage : node scripts/poids-javascript.mjs [https://site] */
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import { pathToFileURL } from "node:url";
import { brotliDecompressSync, gunzipSync } from "node:zlib";

/* `fetch` décompresse sans dire combien d'octets ont voyagé : on lit donc la réponse brute. */
function brut(url) {
  return new Promise((ok, non) => {
    const r = (url.startsWith("https:") ? https : http).get(url, { headers: { "accept-encoding": "br, gzip", "user-agent": "Repere (mesure du poids)" }, timeout: 20000 }, rep => {
      const m = []; rep.on("data", c => m.push(c)); rep.on("error", non);
      rep.on("end", () => (rep.statusCode === 200 ? ok({ corps: Buffer.concat(m), compression: rep.headers["content-encoding"] || "aucune" }) : non(new Error(`${rep.statusCode} ${url}`))));
    });
    r.on("timeout", () => r.destroy(new Error("délai dépassé"))); r.on("error", non);
  });
}
const clair = ({ corps, compression }) => (compression === "br" ? brotliDecompressSync(corps) : compression === "gzip" ? gunzipSync(corps) : corps);

export async function mesurer(site, lire = brut) {
  const page = clair(await lire(site + "/")).toString("utf8");
  const scripts = [...page.matchAll(/<script\b[^>]*\bsrc="(\/[^"]+\.js)"/g)].map(m => m[1]);
  if (!scripts.length) throw new Error("aucun script dans la page");
  return Promise.all(scripts.map(async s => { const r = await lire(site + s); return { nom: s.split("/").pop().replace(/-[0-9a-f]{32}\.js$/, ""), recu: r.corps.length, brut: clair(r).length, compression: r.compression }; }));
}
const ko = n => `${Math.round(n / 1024)} Ko`;
export function tableau(L) {
  const t = L.reduce((a, x) => ({ recu: a.recu + x.recu, brut: a.brut + x.brut }), { recu: 0, brut: 0 });
  return ["| Script du premier chargement | Reçu | Décompressé | Compression |", "|---|---|---|---|",
    ...L.map(x => `| ${x.nom} | ${ko(x.recu)} | ${ko(x.brut)} | ${x.compression} |`), `| **Total** | ${ko(t.recu)} | ${ko(t.brut)} | |`].join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const site = (process.argv[2] || "https://repere-enq.pages.dev").replace(/\/$/, "");
  const t = await mesurer(site).then(tableau, e => `JavaScript du premier chargement : non mesuré (${e.message}).`);
  console.log("POIDS DU JAVASCRIPT, " + site + "\n" + t);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n### JavaScript du premier chargement (production)\n\n${t}\n`);
}
