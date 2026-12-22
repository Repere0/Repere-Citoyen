#!/usr/bin/env node
/* SONDE (lecture seule, runner GitHub) : DÉCRIRE deux jeux de data.gouv.fr avant de coder leur lecture (skill
   ingerer-une-source). Rien n'est écrit ni publié : le journal dit la licence, les colonnes, les valeurs et des exemples.
   1. DINUM, « Observatoire de la qualité des démarches en ligne » (« Vos démarches essentielles »), fichier ODS ;
   2. Service d'information du Gouvernement, « audience-liste-sites » (liste des sites de l'État), fichier CSV.
   Usage : node scripts/sonde-demarches.mjs */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const UA = { "user-agent": "Repere/sonde (application civique ; lecture seule)" };
const lire = async u => { const r = await fetch(u, { headers: UA }); if (!r.ok) throw new Error(`${r.status} ${u}`); return r; };
const court = v => String(v ?? "").replace(/\s+/g, " ").slice(0, 140);

function decrire(nom, lignes) {
  const i = lignes.findIndex(l => l.filter(Boolean).length >= 3);
  if (i < 0) return console.log(`${nom} : aucun en-tête reconnu, ${lignes.length} ligne(s)`);
  const tete = lignes[i], corps = lignes.slice(i + 1).filter(l => l.some(Boolean));
  console.log(`\n### ${nom} : ${corps.length} ligne(s), ${tete.length} colonne(s), en-tête à la ligne ${i + 1}`);
  tete.forEach((t, c) => {
    const v = corps.map(l => l[c]).filter(Boolean), d = [...new Set(v)];
    console.log(`- [${c}] « ${court(t)} » : ${v.length} rempli(s), ${d.length} valeur(s) ; ${d.length <= 14 ? "toutes" : "ex."} : ${d.slice(0, d.length <= 14 ? 14 : 3).map(court).join(" | ")}`);
  });
}
/* CSV avec guillemets ; le séparateur est celui qui domine la première ligne. */
function csv(texte) {
  const t = texte.replace(/^\uFEFF/, ""), l1 = t.split("\n")[0], sep = [";", ",", "\t"].sort((a, b) => l1.split(b).length - l1.split(a).length)[0];
  const L = [[""]]; let q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i], ligne = L[L.length - 1];
    if (q) { if (c === '"' && t[i + 1] === '"') { ligne[ligne.length - 1] += '"'; i++; } else if (c === '"') q = false; else ligne[ligne.length - 1] += c; }
    else if (c === '"') q = true; else if (c === sep) ligne.push(""); else if (c === "\n") L.push([""]); else if (c !== "\r") ligne[ligne.length - 1] += c;
  }
  return L;
}
/* ODS : le ZIP est ouvert par python (présent sur le runner), chaque feuille rendue en lignes. */
const PY = `
import sys,json,zipfile,xml.etree.ElementTree as E
T='{urn:oasis:names:tc:opendocument:xmlns:table:1.0}';X='{urn:oasis:names:tc:opendocument:xmlns:text:1.0}';K='{http://www.w3.org/1999/xlink}href'
out=[]
for f in E.fromstring(zipfile.ZipFile(sys.argv[1]).read('content.xml')).iter(T+'table'):
  R=[]
  for r in f.iter(T+'table-row'):
    L=[]
    for c in r:
      if c.tag not in (T+'table-cell',T+'covered-table-cell'): continue
      v=' '.join(''.join(p.itertext()) for p in c.iter(X+'p')).strip()
      h=[a.get(K) for a in c.iter(X+'a') if a.get(K)]
      if h: v+=' <'+h[0]+'>'
      L+= [v]*min(int(c.get(T+'number-columns-repeated','1')),60)
    while L and not L[-1]: L.pop()
    if L: R.append(L)
  out.append([f.get(T+'name'),R])
print(json.dumps(out))
`;
let rates = 0;
for (const [slug, motif, format] of [
  ["observatoire-de-la-qualite-des-demarches-en-ligne", /./, "ods"],
  ["observatoire-de-lecosysteme-numerique-de-letat-sites-internet", /audience-liste-sites/i, "csv"],
]) {
  try {
    const j = await (await lire(`https://www.data.gouv.fr/api/1/datasets/${slug}/`)).json();
    console.log(`\n## ${j.title}\nproducteur : ${j.organization?.name} ; licence : ${j.license} ; mis à jour : ${j.last_update || j.last_modified} ; fréquence : ${j.frequency}`);
    const R = (j.resources || []).filter(r => motif.test(r.title || "") && String(r.format).toLowerCase() === format).sort((a, b) => String(b.last_modified).localeCompare(String(a.last_modified)));
    R.slice(0, 4).forEach(r => console.log(`- ${r.title} ; ${r.format} ; ${r.filesize} o ; ${r.last_modified} ; ${r.latest}`));
    if (!R.length) throw new Error("aucune ressource au format attendu");
    const buf = Buffer.from(await (await lire(R[0].url)).arrayBuffer());
    if (format === "csv") decrire(R[0].title, csv(buf.toString("utf8")));
    else {
      const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sonde-")), "x.ods"); fs.writeFileSync(f, buf);
      for (const [n, L] of JSON.parse(execFileSync("python3", ["-I", "-c", PY, f], { maxBuffer: 1 << 28 }).toString())) decrire(`${R[0].title} / ${n}`, L);
    }
  } catch (e) { rates++; console.log(`ÉCHEC ${slug} : ${e.message}`); }
}
process.exit(rates ? 1 : 0);
