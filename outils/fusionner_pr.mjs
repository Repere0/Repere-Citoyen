/* FUSIONNER UNE PR, « CLEAN » NE SUFFIT PAS (porteur, 23/12/2026). GitHub affiche `mergeable_state: clean` alors qu'une
 * épreuve attend encore : la protection de `main` n'exige que « gitleaks ». Ici, TOUS les workflows du commit de tête
 * doivent être terminés et verts, l'épreuve et la CI mobile présentes. La fusion est liée à ce commit exact.
 * Ne remplace pas l'accord du porteur. Usage : node outils/fusionner_pr.mjs 123 [--fusionner]   (gh connecté) */
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/* L'épreuve ne se lance pas quand TOUS les fichiers sont dans l'application (epreuve : paths-ignore, « mono/apps/mobile/** ») :
   son absence est alors normale (porteur, 23/12/2026, #214 et #219). Un seul fichier ailleurs, ou une liste vide : exigée. */
export const epreuveSansObjet = fichiers => fichiers.length > 0 && fichiers.every(f => f.startsWith("mono/apps/mobile/"));

/* Rend la liste de ce qui empêche la fusion ; vide = prêt. Une même tâche relancée : seule la dernière compte. */
export function obstacles(pr, runs, { exiges = ["Épreuve", "Mobile"] } = {}) {
  const o = [];
  if (pr.state !== "open") o.push(`la PR est « ${pr.state} »`);
  if (pr.mergeable_state !== "clean") o.push(`état GitHub : ${pr.mergeable_state}`);
  const dernier = new Map();
  for (const r of runs.filter(r => r.head_sha === pr.head.sha)) {
    const avant = dernier.get(r.name);
    if (!avant || r.run_number > avant.run_number) dernier.set(r.name, r);
  }
  for (const e of exiges) if (![...dernier.keys()].some(n => n.startsWith(e))) o.push(`${e} : aucune exécution sur ce commit`);
  for (const [n, r] of dernier) {
    if (r.status !== "completed") o.push(`${n} : ${r.status}`);
    else if (!["success", "skipped", "neutral"].includes(r.conclusion)) o.push(`${n} : ${r.conclusion}`);
  }
  return o;
}

function gh(...a) {
  const r = spawnSync("gh", ["api", ...a], { encoding: "utf8", maxBuffer: 64e6 });
  if (r.status !== 0) { console.error(r.stderr.trim()); process.exit(2); }
  return JSON.parse(r.stdout);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = process.argv[2], R = "repos/Repere0/Repere-Citoyen";
  if (!/^\d+$/.test(n || "")) { console.error("Usage : node outils/fusionner_pr.mjs <numéro> [--fusionner]"); process.exit(2); }
  let pr = gh(`${R}/pulls/${n}`);
  for (let i = 0; i < 6 && pr.mergeable_state === "unknown"; i++) { await new Promise(r => setTimeout(r, 5000)); pr = gh(`${R}/pulls/${n}`); }
  /* Au-delà de 100 fichiers, la liste est incomplète : l'épreuve reste exigée. */
  const fichiers = pr.changed_files <= 100 ? gh(`${R}/pulls/${n}/files?per_page=100`).flatMap(f => [f.filename, f.previous_filename].filter(Boolean)) : [];
  const exiges = epreuveSansObjet(fichiers) ? ["Mobile"] : ["Épreuve", "Mobile"];
  const o = obstacles(pr, gh(`${R}/actions/runs?head_sha=${pr.head.sha}&per_page=100`).workflow_runs, { exiges });
  console.log(`#${n} ${pr.head.sha.slice(0, 8)} : ${o.length ? "PAS PRÊTE\n - " + o.join("\n - ") : "prête, tout est vert sur ce commit"}`);
  if (o.length) process.exit(1);
  if (process.argv.includes("--fusionner")) console.log("fusion " + gh("-X", "PUT", `${R}/pulls/${n}/merge`, "-f", "merge_method=merge", "-f", `sha=${pr.head.sha}`).sha.slice(0, 8));
}
