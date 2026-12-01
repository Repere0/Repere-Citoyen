/* MANIFESTE DES EMPREINTES DES DONNEES PUBLIEES (01/12/2026, mega-patch securite, lot A ; decision du porteur :
 * « liste des empreintes dans Git », pas de cle de signature).
 *
 *   node mono/scripts/empreintes.mjs <dossier-data> <sortie.json> [<copie.json> ...]
 *
 * Ecrit { v, algorithme, genere_le, fichiers: { "chemin/relatif.json": "<sha256 hex>" } } pour chaque fichier du
 * dossier (sauf le manifeste lui-meme). La collecte l'ecrit dans le site publie (site_engendre/data/empreintes.json,
 * lu par le client) ET dans data/empreintes-publication.json, commite par le bot : c'est l'ancre hors Netlify que le
 * build Cloudflare verifie (apps/mobile/scripts/miroir-donnees.mjs). */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const NOM_MANIFESTE = "empreintes.json";
export const sha256 = contenu => createHash("sha256").update(contenu).digest("hex");

export function manifeste(dossier, { maintenant = new Date().toISOString() } = {}) {
  const fichiers = {};
  const parcourir = d => {
    for (const n of readdirSync(d).sort()) {
      const f = join(d, n);
      if (statSync(f).isDirectory()) { parcourir(f); continue; }
      const chemin = relative(dossier, f).split(sep).join("/");
      if (chemin === NOM_MANIFESTE) continue;
      fichiers[chemin] = sha256(readFileSync(f));
    }
  };
  parcourir(dossier);
  return { v: 1, algorithme: "sha256", genere_le: maintenant, fichiers };
}

/* `contenus` : { chemin: texte ou Buffer }. Rend la liste des ecarts (vide = tout est conforme). */
export function ecarts(m, contenus) {
  const out = [];
  for (const [chemin, contenu] of Object.entries(contenus)) {
    const attendu = m && m.fichiers ? m.fichiers[chemin] : undefined;
    if (!attendu) out.push({ chemin, raison: "absent du manifeste" });
    else if (sha256(typeof contenu === "string" ? Buffer.from(contenu, "utf8") : contenu) !== attendu) out.push({ chemin, raison: "empreinte differente" });
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [dossier, ...sorties] = process.argv.slice(2);
  if (!dossier || !sorties.length) { console.error("usage : empreintes.mjs <dossier-data> <sortie.json> [<copie.json> ...]"); process.exit(2); }
  const m = manifeste(dossier);
  const n = Object.keys(m.fichiers).length;
  if (!n) { console.error(`Aucun fichier dans ${dossier} : manifeste refuse (une publication vide n'est pas une publication).`); process.exit(1); }
  const texte = JSON.stringify(m, null, 0).replace(/,"/g, ',\n"') + "\n";
  for (const s of sorties) { mkdirSync(dirname(s), { recursive: true }); writeFileSync(s, texte); }
  console.log(`Empreintes : ${n} fichiers, manifeste ecrit dans ${sorties.join(", ")}`);
}
