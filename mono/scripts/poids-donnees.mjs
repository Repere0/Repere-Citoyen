#!/usr/bin/env node
/* LE POIDS DE LA COLLECTE, PAR FAMILLE (porteur, 22/12/2026). Lecture seule : brut, compressé (gzip), nombre de fichiers,
 * fichier le plus lourd (c'est lui que le lecteur attend). Écrit dans le journal et, sur GitHub, dans le résumé du run.
 * Un fichier demandé d'un coup au-dessus de 1 Mo compressé est signalé ; rien n'est bloqué.
 * Usage : node scripts/poids-donnees.mjs ./data */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
export const SEUIL_GZ = 1024 * 1024;

const fichiers = (d, base = d) => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? fichiers(path.join(d, e.name), base) : e.name.endsWith(".json") ? [path.relative(base, path.join(d, e.name)).split(path.sep).join("/")] : []);
/* Une famille : le dossier (deux niveaux pour le Sénat, qui en a trois), ou le fichier seul. */
export const famille = f => { const p = f.split("/"); return p.length === 1 ? f : p[0] === "senat" && p.length > 2 ? `senat/${p[1]}/` : `${p[0]}/`; };

export function mesurer(dossier) {
  const F = new Map();
  for (const f of fichiers(dossier)) {
    const b = fs.readFileSync(path.join(dossier, f)), gz = gzipSync(b).length, k = famille(f);
    const x = F.get(k) || { famille: k, n: 0, brut: 0, gz: 0, max: { f: "", brut: 0, gz: 0 } };
    x.n++; x.brut += b.length; x.gz += gz; if (gz > x.max.gz) x.max = { f, brut: b.length, gz };
    F.set(k, x);
  }
  return [...F.values()].sort((a, b) => b.brut - a.brut);
}
const o = n => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} Mo` : `${Math.max(1, Math.round(n / 1e3))} Ko`).replace(".", ",");
export function tableau(L) {
  const t = L.reduce((a, x) => ({ n: a.n + x.n, brut: a.brut + x.brut, gz: a.gz + x.gz }), { n: 0, brut: 0, gz: 0 });
  return ["| Famille | Fichiers | Brut | Compressé | Plus lourd, compressé |", "|---|---|---|---|---|",
    ...L.map(x => `| ${x.famille} | ${x.n} | ${o(x.brut)} | ${o(x.gz)} | ${o(x.max.gz)}${x.max.gz > SEUIL_GZ ? " (lourd)" : ""}${x.n > 1 ? ` : ${x.max.f}` : ""} |`),
    `| **Total** | ${t.n} | ${o(t.brut)} | ${o(t.gz)} | |`].join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const t = tableau(mesurer(process.argv[2] || "./data"));
  console.log("POIDS DES DONNÉES\n" + t);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n### Poids des données publiées\n\n${t}\n`);
}
