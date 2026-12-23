#!/usr/bin/env node
/* LA GARDE DES AGENTS (porteur, 23/12/2026) : « Aucun agent ne peut fusionner dans main, deployer en production, modifier
 * les secrets, changer les regles fondamentales du produit, effectuer un push ou une fusion sans mon autorisation ».
 *
 * Claude Code la lance avant chaque commande (.claude/settings.json). Elle REFUSE, FAIT CONFIRMER, ou se tait.
 * CE QU'ELLE N'EST PAS : un verrou. Elle lit le texte d'une commande ; un script ecrit pour la contourner la contournerait.
 * Elle arrete l'erreur et l'exces de zele. Le vrai verrou est chez GitHub (docs/AI-WORKSHOP.md, etape 3).
 * Epreuve : mono/tests/garde-agents.test.mjs. */
import { pathToFileURL } from "node:url";

/* Decoupe en commandes, hors guillemets, pour ne pas confondre un message de commit avec un ordre. */
function commandes(texte) {
  const out = []; let mots = [], mot = "", dedans = false, q = null;
  const finMot = () => { if (dedans) mots.push(mot); mot = ""; dedans = false; };
  const fin = () => { finMot(); if (mots.length) out.push(mots); mots = []; };
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (q) { if (c === q) q = null; else if (c === "\\" && q === '"' && /["\\$`]/.test(texte[i + 1] || "")) mot += texte[++i]; else mot += c; continue; }
    if (c === "'" || c === '"') { q = c; dedans = true; }
    else if (c === "\\" && texte[i + 1] === "\n") i++;
    else if (/[;&|\n(){}`]/.test(c)) fin();
    else if (/\s/.test(c)) finMot();
    else { mot += c; dedans = true; }
  }
  fin();
  return out;
}

/* Les fichiers qui portent les regles : jamais reecrits sans accord, ni par l'editeur ni par une commande. */
const REGLES = /(^|[\/\s"'=>(])(CLAUDE\.md|AGENTS\.md|\.mcp\.json|\.claude(\/[^\s"']*)?|(outils\/)?mistral\/tarifs\.json)(?=$|[\s"'),;])/;
const ENROBAGES = ["timeout", "nice", "ionice", "stdbuf", "setsid", "env", "sudo", "doas", "watch", "strace", "caffeinate"];
const SUIVIES = /^(gh|git|node|npx|pnpm|yarn|npm|bunx|wrangler|netlify|bash|sh|zsh|eval|xargs|sed|perl|tee|cp|mv|rm|python3?)$/;

const REFUS = m => ({ decision: "deny", motif: m });
const ACCORD = m => ({ decision: "ask", motif: m });
const PRESCRIT = "Fusionner est une décision du porteur : node outils/fusionner_pr.mjs <numéro> --fusionner, qu'il confirme lui-même.";

function jugerMots(mots, renfort, prof) {
  mots = [...mots];
  let fusionForcee = false;
  while (mots.length && (/^\w+=/.test(mots[0]) || ["command", "exec", "nohup", "time", "then", "do", "else", "!", "$"].includes(mots[0]))) {
    if (mots[0] === "REPERE_FUSION=1") fusionForcee = true;
    mots.shift();
  }
  if (!mots.length) return null;
  const nom = mots[0].replace(/^.*[\\/]/, "").replace(/\.exe$/i, "").toLowerCase(), a = mots.slice(1);
  if (ENROBAGES.includes(nom)) {
    const i = a.findIndex(x => SUIVIES.test(x.replace(/^.*\//, "")));
    return i >= 0 ? jugerMots(a.slice(i), renfort, prof) : null;
  }
  const regle = ecritUneRegle(nom, a, mots) && (renfort ? REFUS("Un renfort ne modifie pas les règles.") : ACCORD("Cette commande modifie un fichier qui porte les règles du produit ou des agents. La lancer ?"));
  if (regle) return regle;
  if (["bash", "sh", "zsh", "eval", "xargs", "powershell", "pwsh", "cmd"].includes(nom)) {
    if (prof >= 3) return REFUS("Commande trop imbriquée pour être relue : l'écrire directement.");
    return pire(a.filter(x => /\s/.test(x)).map(x => juger1(x, renfort, prof + 1)).concat(nom === "eval" || nom === "xargs" ? jugerMots(a.filter(x => !x.startsWith("-")), renfort, prof + 1) : []));
  }
  if (["npx", "pnpm", "yarn", "npm", "bunx"].includes(nom)) {
    const i = a.findIndex(x => /^(wrangler|netlify|netlify-cli)(@|$)/.test(x));
    return i >= 0 ? jugerMots(["wrangler", ...a.slice(i + 1)], renfort, prof) : null;
  }
  if (["wrangler", "netlify"].includes(nom)) return /\b(deploy|publish|secret|rollback|env:set)\b/.test(a.join(" ")) ? REFUS("Aucun agent ne déploie ni ne touche aux secrets : la production part de main, après une fusion.") : null;
  if (["echo", "printenv", "printf"].includes(nom) && /MISTRAL_API_KEY|OPENAI_API_KEY/.test(a.join(" "))) return REFUS("Une clé ne s'affiche jamais.");
  if (nom === "git") return jugerGit(a, renfort, fusionForcee);
  if (nom === "gh") return jugerGh(a, renfort);
  if (nom === "node") {
    const l = a.join(" ");
    if (/derive_contexte\.mjs/.test(l) && a.includes("--sceller")) return REFUS("Sceller les invariants n'appartient qu'au porteur.");
    if (/fusionner_pr\.mjs/.test(l) && a.includes("--fusionner")) return renfort ? REFUS("Un renfort ne fusionne pas.") : ACCORD("Fusionner cette PR met le site en production. Confirmer ?");
  }
  return null;
}

function ecritUneRegle(nom, a, mots) {
  const vise = x => REGLES.test(String(x).replace(/\\/g, "/"));
  if (mots.some((x, i) => /^\d?>{1,2}\|?$/.test(x) ? vise(mots[i + 1] || "") : /^\d?>{1,2}\|?[^&]/.test(x) && vise(x))) return true;
  if (nom === "cp" || nom === "ln" || nom === "install") return vise(a.at(-1) || "");
  if (["mv", "rm", "tee", "truncate", "unlink", "shred", "chmod", "patch"].includes(nom)) return a.some(vise);
  if (nom === "sed" || nom === "perl") return a.some(x => /^-[a-zA-Z]*i/.test(x) || x.startsWith("--in-place")) && a.some(vise);
  if (nom === "git") return a.some(x => ["checkout", "restore", "rm", "mv"].includes(x)) && a.some(vise);
  /* Un programme ecrit en ligne : on ne sait pas s'il lit ou s'il ecrit, on demande. */
  if (/^(python3?|node|ruby)$/.test(nom)) return a.some(x => /^(-c|-e|--eval|-p)$/.test(x)) && a.some(vise);
  return false;
}

function jugerGit(a, renfort, fusionForcee) {
  a = [...a];
  while (a[0]?.startsWith("-")) a.splice(0, ["-C", "-c", "--git-dir", "--work-tree"].includes(a[0]) ? 2 : 1);
  const [sous, ...r] = a;
  if (renfort && ["commit", "push", "reset", "rebase", "merge", "checkout", "switch", "restore", "clean", "stash"].includes(sous)) return REFUS("Un renfort examine : il ne change ni l'historique ni les fichiers.");
  if (sous !== "push") return null;
  const cibles = r.filter(x => !x.startsWith("-"));
  if (fusionForcee || cibles.some(x => /(^|:|\/|\+)main$/.test(x))) return REFUS("Aucun agent ne pousse sur main.");
  if (r.some(x => x === "--force" || x === "--mirror" || x === "--all" || /^-[a-z]*f/.test(x)) || cibles.some(x => x.startsWith("+"))) return REFUS("Force nue refusée : seul --force-with-lease est permis, sur une branche.");
  return ACCORD("Envoyer cette branche sur GitHub ?");
}

function jugerGh(a, renfort) {
  /* -R / --repo se place n'importe ou : on l'ote avant de lire la sous-commande. */
  a = a.flatMap((m, i) => /^(-R.*|--repo=.*|--repo)$/.test(m) || /^(-R|--repo)$/.test(a[i - 1] || "") ? [] : [m]);
  const [x, y] = a.filter(m => !m.startsWith("-")), l = a.join(" ");
  if (x === "pr" && y === "merge") return REFUS(PRESCRIT);
  if (x === "pr" && ["create", "close", "reopen", "ready"].includes(y)) return renfort ? REFUS("Un renfort ne touche pas aux PR.") : ACCORD("Modifier une pull request publique ?");
  if (["secret", "variable"].includes(x) && !["list", "get", undefined].includes(y)) return REFUS("Aucun agent ne modifie les secrets ni les variables.");
  if (x === "workflow" && ["run", "enable", "disable"].includes(y)) return REFUS("Un agent ne lance pas un workflow à la main : il peut publier.");
  if (x === "api") {
    const ecrit = /(^| )(-X|--method)[ =]?(PUT|POST|PATCH|DELETE)/i.test(l) || /(^| )(-f|-F|--field|--raw-field|--input)\b/.test(l);
    if (/mergePullRequest|enablePullRequestAutoMerge|\/merges?\b|auto_merge/.test(l) && ecrit) return REFUS(PRESCRIT);
    if (ecrit && /\/(rulesets|secrets|variables|dispatches|deployments|branches\/[^ ]+\/protection|environments|collaborators|hooks|keys)\b/.test(l)) return REFUS("Réglages, secrets et déploiements du dépôt : réservés au porteur.");
    if (ecrit && /\/pulls\b/.test(l)) return renfort ? REFUS("Un renfort ne touche pas aux PR.") : ACCORD("Modifier une pull request publique ?");
    if (ecrit && /\/git\/refs|\/contents\//.test(l)) return REFUS("Écrire dans le dépôt passe par une branche et une PR.");
  }
  return null;
}

const pire = l => l.flat().filter(Boolean).sort((a, b) => (a.decision === "deny" ? 0 : 1) - (b.decision === "deny" ? 0 : 1))[0] || null;
/* Le corps d'un bloc <<FIN est un texte, pas un ordre, sauf s'il est donne a un interpreteur. */
function sansBlocs(texte) {
  const ordres = [];
  const reste = texte.replace(/^([^\n]*)<<-?[ \t]*(['"]?)(\w+)\2([^\n]*)\n([\s\S]*?)\n[ \t]*\3(?=\n|$)/gm, (_, avant, _q, _m, apres, corps) => {
    if (/\b(bash|sh|zsh)\b/.test(avant + apres)) ordres.push(corps);
    return avant + " " + apres;
  });
  return [reste, ...ordres];
}
function juger1(texte, renfort, prof = 0) {
  return pire(sansBlocs(texte).flatMap(t => {
    const lire = x => commandes(x).map(m => jugerMots(m, renfort, prof));
    /* Seconde lecture, ligne a ligne : une apostrophe de commentaire ou jamais fermee ne cache pas la suite. */
    return [...lire(t), ...(/(^|\s)#/.test(t) || (t.match(/'/g) || []).length % 2 ? t.split("\n").flatMap(lire) : [])];
  }));
}

export function juger(e) {
  const nom = e.tool_name || "", i = e.tool_input || {};
  if (nom === "Bash" || nom === "PowerShell") return juger1(String(i.command || ""), Boolean(e.agent_type));
  if (nom.startsWith("mcp__") && /merge_pull|auto_merge|project_env|assign_alias|create_deployment|request_promote|request_rollback|push_files|create_or_update_file|_secret/i.test(nom)) return REFUS("Fusion, déploiement, secrets et écriture directe par un connecteur : réservés au porteur.");
  const f = String(i.file_path || i.notebook_path || "").replace(/\\/g, "/");
  if (/^(Edit|Write|NotebookEdit)$/.test(nom) && /(^|\/)(CLAUDE\.md|AGENTS\.md|\.mcp\.json|\.claude\/.*|outils\/mistral\/tarifs\.json)$/.test(f)) return ACCORD("Ce fichier porte les règles du produit ou des agents. Le modifier ?");
  return null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let t = ""; for await (const m of process.stdin) t += m;
  let v; try { v = juger(JSON.parse(t)); } catch (e) { console.error(`garde des agents : entrée illisible, refusée (${e.message})`); process.exit(2); }
  if (v) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: v.decision, permissionDecisionReason: v.motif } }));
}
