#!/usr/bin/env node
/* LA VEILLE CITOYENNE (porteur, 08/12/2026) : chaque nouveau document officiel publié dans un flux surveillé
 * devient une note « à traiter » dans docs/obsidian/07-Veille/AAAA-MM-JJ-titre.md.
 *
 * SOURCES (vérifiées le 08/12/2026 sur la page « Les fils RSS de l'Assemblée nationale ») : l'Assemblée ne publie
 * AUCUN flux propre aux textes déposés ou aux dossiers législatifs ; le plus proche est « Publications
 * parlementaires » (les derniers documents publiés sur le site). Légifrance : aucun flux RSS public vérifié,
 * donc rien n'est branché (ajouter une entrée à SOURCES le jour où un flux officiel existe).
 *
 * Sécurité : le flux est une donnée extérieure. Seuls les liens vers assemblee-nationale.fr ou legifrance.gouv.fr
 * sont gardés ; le titre est écrit en texte, jamais exécuté. Aucune dépendance (fetch natif, lecture du XML par
 * expressions régulières : un flux RSS ou Atom n'a besoin que de titre, lien et date).
 * Usage : node scripts/veille-citoyenne.mjs [--max 20] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const DOSSIER = "docs/obsidian/07-Veille";
export const SOURCES = [
  { nom: "Assemblée nationale — publications parlementaires", url: "https://www2.assemblee-nationale.fr/feeds/detail/documents-parlementaires" },
];
const HOTES = [/(^|\.)assemblee-nationale\.fr$/, /(^|\.)legifrance\.gouv\.fr$/];

export function lienAccepte(lien) {
  try {
    const u = new URL(lien);
    return (u.protocol === "https:" || u.protocol === "http:") && HOTES.some(h => h.test(u.hostname));
  } catch { return false; }
}

const ENTITES = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " " };
/* Ordre voulu (CodeQL, 08/12/2026) : balises retirées AVANT le décodage des entités, puis plus aucun chevron
   (« &lt;script » non fermé redevenait « <script » dans une note qu'Obsidian affiche en HTML). */
/* Balises retirées jusqu'à stabilité (« <scr<script>ipt> » ne laisse rien), puis chevrons neutralisés. */
const sansBalises = t => { let avant; do { avant = t; t = t.replace(/<[^<>]*>/g, ""); } while (t !== avant); return t; };
const decoder = s => sansBalises(String(s || "")
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1"))
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, e) => ENTITES[e])
  .replace(/[<>]/g, c => (c === "<" ? "‹" : "›")).replace(/\s+/g, " ").trim();
const balise = (bloc, nom) => { const m = bloc.match(new RegExp(`<${nom}\\b[^>]*>([\\s\\S]*?)</${nom}>`, "i")); return m ? m[1] : ""; };
const jourParis = d => { const t = new Date(d); return isNaN(t) ? null : new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(t); };

/* RSS 2.0 (<item>) ou Atom (<entry>, lien dans href). */
export function analyserFlux(xml) {
  const blocs = [...String(xml).matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/gi)].map(m => m[0]);
  return blocs.map(b => {
    const atom = b.match(/<link\b[^>]*href="([^"]+)"/i);
    const lien = decoder(balise(b, "link")) || (atom ? decoder(atom[1]) : "");
    return { titre: decoder(balise(b, "title")), lien, date: jourParis(decoder(balise(b, "pubDate") || balise(b, "updated") || balise(b, "published") || balise(b, "dc:date"))) };
  }).filter(x => x.titre && x.lien);
}

const slug = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-$/, "");
const yaml = s => JSON.stringify(String(s ?? "").replace(/[\r\n]+/g, " "));

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const enLettres = j => { const [a, m, d] = j.split("-").map(Number); return `${d === 1 ? "1er" : d} ${MOIS[m - 1]} ${a}`; };

/* 15/12/2026 (V8 1.3) : le flux de l'Assemblée annonce parfois une date POSTÉRIEURE au relevé (note du 16/12 écrite le
   09/12). Une note n'est jamais datée du futur : elle est classée au jour du relevé, et la date annoncée est gardée,
   écrite comme telle. `releve` : le jour du relevé à Paris (argument pour figer l'horloge dans les tests). */
export function noteDeVeille(item, source, releve = jourParis(Date.now())) {
  const future = item.date && item.date > releve;
  const date = future ? releve : (item.date || releve);
  const publie = future
    ? `- Date annoncée par le flux : ${enLettres(item.date)}, postérieure au relevé du ${enLettres(releve)} ; la note est classée au jour du relevé`
    : `- Publié le ${date}`;
  return {
    fichier: `${date}-${slug(item.titre) || "texte"}.md`,
    contenu: ["---", "type: veille", "statut: à traiter", `date: ${date}`, ...(future ? [`date_flux: ${item.date}`] : []), `titre: ${yaml(item.titre)}`, `lien: ${yaml(item.lien)}`,
      `source: ${yaml(source)}`, "tags: [veille]", "---", "", `# ${item.titre}`, "", publie, `- Texte officiel : ${item.lien}`,
      `- Source : ${source}`, "", "> [!todo] À traiter : le lire, décider s'il concerne Repère, puis passer le statut à « traité » ou « écarté ».", ""].join("\n"),
  };
}

/* Les liens déjà vus (frontmatter « lien: » des notes existantes). */
function liensConnus(dossier) {
  if (!fs.existsSync(dossier)) return new Set();
  return new Set(fs.readdirSync(dossier).filter(f => f.endsWith(".md")).map(f => {
    const m = fs.readFileSync(path.join(dossier, f), "utf8").match(/^lien: (".*")$/m);
    try { return m ? JSON.parse(m[1]) : null; } catch { return null; }
  }).filter(Boolean));
}

export function ecrireVeille(dossier, items, source, max = 20) {
  fs.mkdirSync(dossier, { recursive: true });
  const connus = liensConnus(dossier);
  const crees = [];
  for (const it of items) {
    if (crees.length >= max || !lienAccepte(it.lien) || connus.has(it.lien)) continue;
    let n = noteDeVeille(it, source);
    for (let i = 2; fs.existsSync(path.join(dossier, n.fichier)); i++) n = { ...n, fichier: n.fichier.replace(/(-\d+)?\.md$/, `-${i}.md`) };
    fs.writeFileSync(path.join(dossier, n.fichier), n.contenu, "utf8");
    connus.add(it.lien); crees.push(n.fichier);
  }
  return crees;
}

async function main() {
  const a = process.argv.slice(2); const i = a.indexOf("--max");
  const max = i >= 0 ? Number(a[i + 1]) : 20;
  let erreurs = 0;
  for (const s of SOURCES) {
    try {
      const r = await fetch(s.url, { headers: { "user-agent": "Repere-veille (repere0@protonmail.com)" }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const crees = ecrireVeille(DOSSIER, analyserFlux(await r.text()), s.nom, max);
      console.log(`${s.nom} : ${crees.length} nouvelle(s) note(s)`);
    } catch (e) { erreurs++; console.log(`::warning::Veille, ${s.nom} : ${e.message}`); }
  }
  /* Une source injoignable ne bloque pas la synchro du coffre : un avertissement suffit (code de sortie 0). */
  if (erreurs) console.log(`Veille : ${erreurs} source(s) injoignable(s) sur ${SOURCES.length}.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
