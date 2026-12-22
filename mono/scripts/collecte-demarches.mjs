#!/usr/bin/env node
/* LES DÉMARCHES DE L'ÉTAT — 22/12/2026 (brief du porteur : élargir Outils au-delà de 32 services).
 *
 * Usage : node scripts/collecte-demarches.mjs ./data
 * Source : « Observatoire de la qualité des démarches en ligne » (« Vos démarches essentielles »), Direction
 * interministérielle du numérique, data.gouv.fr, Licence Ouverte 2.0, trimestriel, fichier ODS.
 * Écrit data/demarches-etat.json : { v, genere_le, edition, source, demarches: [{ id, nom, domaine, usagers, statut, fc, url }] }.
 *
 * COLONNES : relevées sur le runner le 22/12/2026 (sonde), 243 lignes, 233 avec une adresse https. Une colonne renommée, une
 * licence illisible ou moins de 150 démarches : rien n'est écrit, le fichier de la veille reste.
 * CE QUE LE SCRIPT NE FAIT PAS : reprendre la satisfaction, les volumes ou le taux de recours (ils inviteraient à
 * classer, invariant 3), ouvrir les adresses, en deviner une. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const SLUG = "observatoire-de-la-qualite-des-demarches-en-ligne";
export const MINIMUM = 150;
const COLONNES = { nom: "Nom Démarche", id: "ID Démarche", domaine: "Périmètre Ministériel (AC/SG)", statut: "Statut En ligne", usagers: "Categories Usagers", fc: "FranceConnect", url: "URL Démarche" };

/* Un ODS est un ZIP qui contient content.xml ; python (présent sur le runner) l'ouvre sans dépendance. */
const PY = `
import sys,json,zipfile,xml.etree.ElementTree as E
T='{urn:oasis:names:tc:opendocument:xmlns:table:1.0}';X='{urn:oasis:names:tc:opendocument:xmlns:text:1.0}'
R=[]
for r in next(E.fromstring(zipfile.ZipFile(sys.argv[1]).read('content.xml')).iter(T+'table')).iter(T+'table-row'):
  L=[]
  for c in r:
    if c.tag in (T+'table-cell',T+'covered-table-cell'):
      L+=[' '.join(''.join(p.itertext()) for p in c.iter(X+'p')).strip()]*min(int(c.get(T+'number-columns-repeated','1')),60)
  while L and not L[-1]: L.pop()
  if L: R.append(L)
print(json.dumps(R))
`;
export function lireOds(fichier) {
  return JSON.parse(execFileSync("python3", ["-I", "-c", PY, fichier], { maxBuffer: 1 << 27 }).toString());
}

export function lireDemarches(lignes) {
  const tete = (lignes[0] || []).map(x => String(x).trim());
  const rang = {};
  for (const [k, nom] of Object.entries(COLONNES)) {
    rang[k] = tete.indexOf(nom);
    if (rang[k] < 0) throw new Error(`colonne « ${nom} » absente ; colonnes reçues : ${tete.join(" | ")}`);
  }
  const demarches = []; let ecartees = 0;
  for (const l of lignes.slice(1)) {
    const v = k => String(l[rang[k]] ?? "").replace(/\s+/g, " ").trim();
    if (!v("nom") || !v("id") || !/^https:\/\/[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(v("url"))) { ecartees++; continue; }
    demarches.push({ id: v("id"), nom: v("nom"), domaine: v("domaine"), usagers: v("usagers").split(",").map(x => x.trim()).filter(Boolean), statut: v("statut"), fc: /^FranceConnect/.test(v("fc")), url: v("url") });
  }
  demarches.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  return { demarches, ecartees };
}

export function edition(titre) {
  const m = /\(([a-zà-ÿ]+)[- ](20\d\d)\)/i.exec(String(titre));
  return m ? `${m[1].toLowerCase()} ${m[2]}` : null;
}

async function principal(sortie) {
  const lire = async u => { const r = await fetch(u, { headers: { "user-agent": "Repere/collecte (application civique)" } }); if (!r.ok) throw new Error(`HTTP ${r.status} : ${u}`); return r; };
  const j = await (await lire(`https://www.data.gouv.fr/api/1/datasets/${SLUG}/`)).json();
  if (!["lov2", "fr-lo"].includes(j.license)) throw new Error(`licence inattendue : ${j.license}`);
  const res = (j.resources || []).filter(r => String(r.format).toLowerCase() === "ods" && edition(r.title)).sort((a, b) => String(b.last_modified).localeCompare(String(a.last_modified)))[0];
  if (!res) throw new Error("aucune édition au format ODS");
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "demarches-")), "x.ods");
  fs.writeFileSync(tmp, Buffer.from(await (await lire(res.url)).arrayBuffer()));
  const { demarches, ecartees } = lireDemarches(lireOds(tmp));
  if (demarches.length < MINIMUM) throw new Error(`${demarches.length} démarches lues, ${MINIMUM} au moins attendues`);
  const maj = String(res.last_modified).slice(0, 10);
  const contenu = JSON.stringify({ v: 1, genere_le: new Date().toISOString().slice(0, 10), edition: edition(res.title),
    source: { producteur: "Direction interministérielle du numérique (DINUM)", jeu: "Vos démarches essentielles", licence: "Licence Ouverte 2.0", url: `https://www.data.gouv.fr/datasets/${SLUG}`, maj }, demarches });
  fs.writeFileSync(path.join(sortie, "demarches-etat.json"), contenu);
  console.log(`démarches de l'État : ${demarches.length} publiées, ${ecartees} écartées (sans adresse https), édition ${edition(res.title)}, ${Math.round(Buffer.byteLength(contenu) / 1024)} Ko (${Math.round(gzipSync(contenu).length / 1024)} Ko compressé)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  principal(process.argv[2] || "./data").catch(e => { console.error("démarches de l'État : " + e.message + " ; rien n'est écrit"); process.exit(1); });
}
