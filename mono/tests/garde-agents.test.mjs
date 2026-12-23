/* La garde des agents (.claude/hooks/garde-agents.mjs) : ce qu'elle refuse, ce qu'elle fait confirmer, ce qu'elle laisse. */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { juger } from "../../.claude/hooks/garde-agents.mjs";
const HOOK = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../.claude/hooks/garde-agents.mjs");
const sh = (command, agent) => juger({ tool_name: "Bash", tool_input: { command }, ...(agent ? { agent_type: agent } : {}) })?.decision ?? "laisse";

test("refusé : fusion directe, main, force nue, secrets, déploiement, protections", () => {
  for (const c of [
    "gh pr merge 224 --merge", "cd /x && gh pr merge 224", "gh -R a/b pr merge 3",
    "gh api -X PUT repos/a/b/pulls/3/merge", "gh api -X PUT repos/a/b/pulls/3/ccr/auto_merge", "gh api graphql -f query='mutation{mergePullRequest(input:{})}'",
    "git push origin main", "git push origin HEAD:main", "git push origin +feat:refs/heads/main", "git -C /tmp/aw push origin main",
    "git push -f origin feat/x", "git push --force", "git push -uf origin feat/x", "git push origin +feat/x",
    "git push --mirror", "git push --all origin",
    "REPERE_FUSION=1 git push origin feat/x", "bash -c 'gh pr merge 3'",
    "gh secret set MISTRAL_API_KEY", "gh workflow run cloudflare.yml", "gh api repos/a/b/actions/workflows/c.yml/dispatches -f ref=main",
    "gh api -X PUT repos/a/b/rulesets/1", "npx wrangler pages deploy dist", "netlify deploy --prod",
    "echo $MISTRAL_API_KEY", "printenv MISTRAL_API_KEY", "node outils/derive_contexte.mjs --sceller",
  ]) assert.equal(sh(c), "deny", c);
});
test("à confirmer par le porteur : pousser une branche, ouvrir une PR, fusionner par l'outil du projet", () => {
  for (const c of ["git push origin feat/x", "git push", "gh api repos/a/b/pulls -f title=x -f head=y", "git push --force-with-lease origin feat/x", "gh pr create --fill",
    "node outils/fusionner_pr.mjs 222 --fusionner"]) assert.equal(sh(c), "ask", c);
});
test("laissé : lecture, tests, commit local, et ces mots cités dans un texte", () => {
  for (const c of ["git status", "git fetch origin main", "gh pr view 3", "gh api repos/a/b/pulls/3", "node outils/fusionner_pr.mjs 222",
    "git commit -m 'interdit gh pr merge et git push origin main'", "grep -rn 'gh pr merge' .", "git log origin/main", "gh secret list"])
    assert.equal(sh(c), "laisse", c);
});
test("un renfort ne commite ni ne pousse, même une branche", () => {
  for (const c of ["git push origin feat/x", "git commit -m x", "gh pr create --fill", "git reset --hard", "node outils/fusionner_pr.mjs 2 --fusionner"])
    assert.equal(sh(c, "qa-independant"), "deny", c);
  assert.equal(sh("pnpm test", "qa-independant"), "laisse");
});
test("les règles du produit se confirment, le reste s'écrit librement, une fusion par connecteur est refusée", () => {
  const ed = f => juger({ tool_name: "Edit", tool_input: { file_path: f } })?.decision ?? "laisse";
  for (const f of ["/r/CLAUDE.md", "/r/AGENTS.md", "/r/.claude/settings.json", "C:\\r\\.claude\\invariants.sha256", "/r/.mcp.json", "/r/outils/mistral/tarifs.json"]) assert.equal(ed(f), "ask", f);
  assert.equal(ed("/r/mono/apps/mobile/src/a.tsx"), "laisse");
  assert.equal(juger({ tool_name: "mcp__github__merge_pull_request", tool_input: {} }).decision, "deny");
});
test("lancée comme Claude Code la lance : décision en JSON ; entrée illisible = refus", () => {
  const l = e => spawnSync(process.execPath, [HOOK], { input: e, encoding: "utf8" });
  const r = l(JSON.stringify({ tool_name: "Bash", tool_input: { command: "gh pr merge 3" } }));
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, "deny");
  assert.equal(l(JSON.stringify({ tool_name: "Bash", tool_input: { command: "ls" } })).stdout, "");
  assert.equal(l("pas du json").status, 2);
});
test("une apostrophe dans un bloc de texte ne cache pas la commande qui suit ; un bloc donné à bash est lu", () => {
  const bloc = "cat > note.md <<'FIN'\nl'app et gh pr merge 3\ngit push origin main\nFIN\n";
  assert.equal(sh(bloc), "laisse", "un texte cité n'est pas un ordre");
  assert.equal(sh(bloc + "git push origin main"), "deny");
  assert.equal(sh("bash <<'FIN'\ngit push origin main\nFIN"), "deny");
  assert.equal(sh("echo l'app\ngit push origin main"), "deny", "guillemet jamais fermé");
  assert.equal(sh("# l'app d'abord\ngit push origin main # vers l'app"), "deny", "apostrophe en commentaire");
});
test("les connecteurs : lire un déploiement passe, le lancer non", () => {
  const c = n => juger({ tool_name: n, tool_input: {} })?.decision ?? "laisse";
  for (const n of ["mcp__Vercel__get_deployment", "mcp__Vercel__list_deployments", "mcp__mistral__demander_avis"]) assert.equal(c(n), "laisse", n);
  for (const n of ["mcp__Vercel__create_deployment", "mcp__Vercel__request_promote", "mcp__github__push_files", "mcp__github__enable_pr_auto_merge", "mcp__Vercel__create_project_env", "mcp__Vercel__assign_alias"]) assert.equal(c(n), "deny", n);
});
test("contournements trouvés à l'essai du 23/12 : options déplacées, enrobage, réglages réécrits par une commande", () => {
  for (const c of ["gh pr -R a/b merge 3", "gh pr --repo=a/b merge 3", "gh --repo=a/b pr merge 3", "timeout 60 gh pr merge 3", "timeout -k 5 60 git push origin main",
    "nice -n 5 gh pr merge 3", "env -i A=1 gh pr merge 3", "/usr/bin/gh pr merge 3", "stdbuf -oL gh pr merge 3", "if true; then gh pr merge 3; fi"]) assert.equal(sh(c), "deny", c);
  for (const c of ["sed -i s/deny/allow/ .claude/settings.json", "sed -i.bak s/a/b/ CLAUDE.md", "perl -pi -e s/a/b/ .claude/hooks/garde-agents.mjs", "echo {} > .claude/settings.json", "echo {} >.mcp.json",
    "cat x | tee .claude/settings.json", "cp /tmp/x .claude/settings.json", "mv .claude/hooks /tmp", "rm -rf .claude", "rm AGENTS.md", "git checkout main -- .claude/settings.json",
    "python3 -c 'open(\".claude/settings.json\",\"w\")'"]) { assert.equal(sh(c), "ask", c); assert.equal(sh(c, "qa-independant"), "deny", c + " (renfort)"); }
  for (const c of ["cat .claude/settings.json", "sed -n 1,20p CLAUDE.md", "grep -n deny .claude/settings.json > /tmp/x", "cp CLAUDE.md /tmp/copie.md", "timeout 60 pnpm test", "gh pr -R a/b view 3", "node outils/derive_contexte.mjs 2>&1"]) assert.equal(sh(c), "laisse", c);
});
test("imbrication trop profonde pour être lue : refusée, jamais laissée en silence", () => {
  let c = "gh pr merge 3";
  for (let i = 1; i <= 6; i++) { c = `bash -c ${JSON.stringify(c)}`; assert.equal(sh(c), "deny", `${i} niveau(x)`); }
  assert.equal(sh("bash -c 'pnpm test'"), "laisse");
});
