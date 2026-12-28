/* DETTE TECHNIQUE TEMPORAIRE (28/11/2026, porteur). Les donnees de base viennent encore des blocs REPERE_* de
 * app_repere_v18_20.html (17 Mo, ere mono-fichier, avant le 23/09/2026). Ce fichier ne doit PAS grossir : toute
 * nouvelle donnee passe par un script de collecte avec sa provenance (skill ingerer-une-source), jamais par un bloc
 * ajoute au HTML. Objectif : que chaque bloc soit remplace par une collecte, puis supprimer le HTML et cette etape.
 * Ne jamais editer un bloc a la main (CLAUDE.md). */
// npm run build:web : export web (dist/) + donnees + PWA. Sans variable d'environnement
// shell, pour fonctionner aussi sous Windows.
import { spawnSync } from "node:child_process";
import { existsSync, cpSync, rmSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { appliquer } from "./pwa.mjs";
import { allegerPolices } from "./polices-web.mjs";
import { miroir, verdictMiroir, chargerManifeste, conformite, FICHIERS, BASE_PUBLIQUE } from "./miroir-donnees.mjs";
import { BASE_DOSSIER, lecteurDossier } from "./artefact-collecte.mjs";
import { manifeste as calculerManifeste, NOM_MANIFESTE } from "../../../scripts/empreintes.mjs";
import { writeFileSync } from "node:fs";
import { ecrirePublication, noterDesynchro } from "./publication.mjs";
import { ecrireSeo } from "./seo.mjs";

const app = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(app, "dist");
const donnees = join(app, "..", "..", "data");
// Les donnees ne sont pas dans le depot : on les extrait du fichier autonome le plus recent, comme la CI
// (mobile.yml : app_repere_v18_*.html, sans .bak, tri par version). Aucun `pnpm` requis.
if (!existsSync(donnees)) {
  const racine = join(app, "..", "..", "..");
  const html = readdirSync(racine).filter(f => /^app_repere_v18_\d+\.html$/.test(f))
    .sort((a, b) => parseInt(a.match(/_(\d+)\.html/)[1], 10) - parseInt(b.match(/_(\d+)\.html/)[1], 10)).pop();
  if (!html) { console.error("Aucun app_repere_v18_*.html a la racine du depot : impossible d'extraire les donnees."); process.exit(1); }
  console.log("Extraction des donnees depuis " + html);
  const x = spawnSync(process.execPath, [join(app, "..", "..", "scripts", "extract-html.js"), join(racine, html), donnees], { stdio: "inherit" });
  if (x.status !== 0 || !existsSync(donnees)) { console.error("L'extraction des donnees a echoue."); process.exit(x.status || 1); }
}
/* INTEGRITE (01/12/2026, mega-patch securite, lot A). Le manifeste vient de GIT (commite par le bot de collecte),
   jamais de Netlify : un fichier de Netlify qui en differe n'est pas copie et la production n'est pas deployee. En CI,
   un manifeste absent bloque aussi (on ne publie pas ce qu'on ne peut pas verifier) ; sur un PC, avertissement. */
const fichierManifeste = join(app, "..", "..", "..", "data", "empreintes-publication.json");
const manifesteGit = chargerManifeste(fichierManifeste);
if (!manifesteGit) {
  const msg = `aucun manifeste d'empreintes dans Git (${fichierManifeste}) : les fichiers de ${BASE_PUBLIQUE} ne peuvent pas etre verifies.`;
  if (process.env.CI) { console.error("ECHEC : " + msg); process.exit(1); }
  console.warn("ATTENTION (hors CI, le build continue sans verification) : " + msg);
}
const r = spawnSync("npx", ["expo", "export", "--platform", "web", "--output-dir", "dist"], {
  cwd: app, stdio: "inherit", shell: true,
  env: { ...process.env, EXPO_PUBLIC_REPERE_DONNEES: "/data", CI: "1", EXPO_OFFLINE: "1" },
});
if (r.status !== 0) process.exit(r.status || 1);
rmSync(join(dist, "data"), { recursive: true, force: true });
cpSync(donnees, join(dist, "data"), { recursive: true });
// La presidentielle est publiee dans data/ a la racine du depot (pas produite par l'extraction).
const pres = join(app, "..", "..", "..", "data", "presidentielle-2027");
if (existsSync(pres) && !existsSync(join(dist, "data", "presidentielle-2027"))) cpSync(pres, join(dist, "data", "presidentielle-2027"), { recursive: true });
/* 28/12/2026 : REPERE_DONNEES_COLLECTE = le dossier de l'artefact de la collecte (artefact-collecte.mjs). Sans lui : Netlify, comme avant.
   Dans les deux cas, le manifeste de Git décide de ce qui est accepté. */
const collecte = process.env.REPERE_DONNEES_COLLECTE;
const origine = collecte ? "l'artefact de la collecte" : BASE_PUBLIQUE;
console.log("Donnees de la collecte lues dans : " + origine);
const m = await miroir(join(dist, "data"), { manifeste: manifesteGit, ...(collecte ? { base: BASE_DOSSIER, fetchFn: lecteurDossier(collecte) } : {}) });
console.log(`Donnees publiques completees : ${m.copies.length} fichier(s) copie(s)` + (m.manquants.length ? `, ${m.manquants.length} introuvable(s) : ${m.manquants.slice(0, 8).join(", ")}` : ""));
console.log(`Donnees de la collecte : ${m.remplaces.length} fichier(s) extrait(s) remplace(s) par ceux de la collecte (verifies par le manifeste de Git)`
  + (m.perimes.length ? `, ${m.perimes.length} NON remplace(s) : ${m.perimes.slice(0, 8).join(", ")}` : ""));
{
  const v = verdictMiroir(m);
  if (v.alteres.length) {
    console.error(`ECHEC : ${v.alteres.length} fichier(s) de ${origine} ne correspondent pas au manifeste de Git : `
      + v.alteres.slice(0, 8).map(a => `${a.chemin} (${a.raison})`).join(", ") + ". Rien n'est deploye.");
    noterDesynchro(app); process.exit(1);
  }
  /* Le témoin de désynchronisation n'est posé que si une empreinte DIFFÈRE : Netlify injoignable bloque aussi, mais n'est pas un désaccord. */
  if (v.perimes.length) {
    const msg = `${v.perimes.length} fichier(s) produit(s) avec les releves de la nuit n'ont pas pu etre pris de ${origine} (${v.perimes.slice(0, 5).join(", ")}) : la production partirait avec les donnees du bloc fige.`;
    if (process.env.CI) { console.error("ECHEC : " + msg + " Rien n'est deploye."); if (v.perimes.some(x => /empreinte differente/.test(x))) noterDesynchro(app); process.exit(1); }
    console.warn("ATTENTION (hors CI, le build continue) : " + msg);
  }
  if (v.bloquant && !v.perimes.length) {
    const msg = `${v.manquent.length} fichiers publics sur ${FICHIERS.length} introuvables (${v.manquent.slice(0, 5).join(", ")}…) : ${origine} est-il joignable ?`;
    if (process.env.CI) { console.error("ECHEC : l'application partirait sans ses donnees. " + msg); process.exit(1); }
    console.warn("ATTENTION (hors CI, le build continue) : " + msg);
  }
}
/* GARDE FINALE (02/12/2026) : ce qui part en production est ce que la collecte a publie, et l'index porte la date
   des maires releves. Mesure avant ce correctif : maires, comptes et autres elus du bloc fige depuis au moins le 28/11. */
if (manifesteGit) {
  const c = conformite(join(dist, "data"), manifesteGit);
  if (c.erreurs.length) {
    const msg = `${c.erreurs.length} ecart(s) avec la collecte : ${c.erreurs.slice(0, 6).join(" ; ")}`;
    if (process.env.CI) { console.error("ECHEC : " + msg + ". Rien n'est deploye."); process.exit(1); }
    console.warn("ATTENTION (hors CI, le build continue) : " + msg);
  } else console.log("Conformite a la collecte : index, departements et regions identiques au manifeste de Git, maires releves dates");
}
/* 25/12/2026 (porteur) : la date et l'heure de la derniere collecte enregistree, montrees par « Couverture des donnees ». */
ecrirePublication(dist, manifesteGit);
/* Le manifeste servi au client : TOUS les fichiers de dist/data (extraction + copies verifiees), lu par
   packages/data-utils/src/client.js pour refuser une copie corrompue ou d'une autre generation. */
{
  const mc = calculerManifeste(join(dist, "data"));
  writeFileSync(join(dist, "data", NOM_MANIFESTE), JSON.stringify(mc));
  console.log(`Empreintes : ${Object.keys(mc.fichiers).length} fichiers dans dist/data/${NOM_MANIFESTE}`);
}
const pol = await allegerPolices(dist);
console.log(`Polices web : ${Math.round(pol.avant / 1024)} Ko de TTF -> ${Math.round(pol.apres / 1024)} Ko de woff2 (${pol.pictogrammes} pictogrammes Ionicons)`);
appliquer(app, dist);
{
  const r = ecrireSeo(dist);
  console.log(`Référencement : ${r.pages} pages d'écran, ${r.senateurs} fiches de sénateurs lisibles sans JavaScript, ${r.indexable ? `robots.txt et sitemap.xml (production) : ${r.adresses} adresses${r.absentes.length ? `, FAMILLE ABSENTE : ${r.absentes.join(", ")}` : ""}` : "robots.txt fermé (aperçu ou local)"}`);
}
console.log("PWA prete dans apps/mobile/dist");
