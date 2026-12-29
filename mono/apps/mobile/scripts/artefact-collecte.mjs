/* LES DONNÉES DE LA COLLECTE, SANS NETLIFY (28/12/2026, docs/collecte-cloudflare.md).
 * La collecte dépose site_engendre/data dans un artefact GitHub ; la construction Cloudflare le prend ici. La preuve reste la même qu'avec Netlify :
 * chaque fichier doit avoir l'empreinte du manifeste de Git (miroir-donnees.mjs).
 * Usage : node scripts/artefact-collecte.mjs <dossier>   (GH_TOKEN en lecture sur Actions, GITHUB_REPOSITORY). Écrit le dossier, ou dit pourquoi non :
 * code 0 et sortie « absent » si aucun artefact n'est gardé, code 1 si l'API ou l'archive échoue. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const NOM_ARTEFACT = "donnees-collecte";

/* GitHub garde un artefact 90 jours (collecte.yml) puis l'efface, mais le liste encore. */
const GARDE_JOURS = 90;
/* Le plus récent encore gardé, produit par `main` de CE dépôt : une copie (fork) peut nommer sa branche « main ». */
export function choisir(artefacts, maintenant = Date.now()) {
  return (artefacts || []).filter(a => a.name === NOM_ARTEFACT && maintenant - Date.parse(a.created_at) < GARDE_JOURS * 864e5 && a.workflow_run?.head_branch === "main"
    && a.workflow_run.repository_id != null && a.workflow_run.head_repository_id === a.workflow_run.repository_id)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0] || null;
}

/* Le même contrat que fetch, sur un dossier : miroir() ne change pas. Un chemin qui sort du dossier répond 404. */
export const BASE_DOSSIER = "https://dossier.invalid/data";
export function lecteurDossier(dossier) {
  const racine = resolve(dossier) + sep;
  return async url => {
    const f = resolve(racine, String(url).slice(BASE_DOSSIER.length + 1).split("?")[0]);
    return f.startsWith(racine) && existsSync(f) ? new Response(readFileSync(f)) : new Response("", { status: 404 });
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const dossier = process.argv[2], depot = process.env.GITHUB_REPOSITORY;
  if (!dossier || !depot) { console.error("usage : GITHUB_REPOSITORY=proprietaire/depot node scripts/artefact-collecte.mjs <dossier>"); process.exit(2); }
  const gh = (chemin, enc) => {
    const r = spawnSync("gh", ["api", chemin], { encoding: enc, maxBuffer: 1024 ** 3 });
    if (r.status !== 0) { console.error(`ECHEC : gh api ${chemin.split("?")[0]} : ${String(r.stderr).trim().slice(0, 300)}`); process.exit(1); }
    return r.stdout;
  };
  const a = choisir(JSON.parse(gh(`repos/${depot}/actions/artifacts?name=${NOM_ARTEFACT}&per_page=50`, "utf8")).artifacts);
  if (!a) { console.log("absent"); process.exit(0); }
  const zip = join(mkdtempSync(join(tmpdir(), "collecte-")), "donnees.zip");
  writeFileSync(zip, gh(`repos/${depot}/actions/artifacts/${a.id}/zip`, "buffer"));
  mkdirSync(dossier, { recursive: true });
  const u = spawnSync("unzip", ["-q", "-o", zip, "-d", dossier], { encoding: "utf8" });
  if (u.status !== 0 || !existsSync(join(dossier, "index.json"))) { console.error(`ECHEC : archive de la collecte illisible : ${String(u.stderr).slice(0, 300)}`); process.exit(1); }
  console.log(`artefact ${a.id} du ${a.created_at}, ${Math.round(a.size_in_bytes / 1048576)} Mo`);
}
