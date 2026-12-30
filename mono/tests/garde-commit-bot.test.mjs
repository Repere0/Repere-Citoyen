/* LISTE BLANCHE DU BOT DE COLLECTE (01/12/2026, mega-patch securite, lot A).
 * L'App « repere-collecte » est la seule identite qui contourne la protection de main. Ce qu'elle commite ne passe
 * par aucune relecture : elle ne doit donc pouvoir enregistrer QUE des sorties de donnees de la chaine, jamais du
 * code. La liste vivait en ligne dans collecte.yml, sans test ; elle vit desormais dans scripts/garde-commit-bot.mjs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { horsListe } from "../scripts/garde-commit-bot.mjs";

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "..", "scripts", "garde-commit-bot.mjs");

test("les sorties habituelles de la collecte passent (mesure : les commits du bot du 25 au 30/11/2026)", () => {
  assert.deepEqual(horsListe([
    "data/auto/actus-brouillon.md", "data/etat_collecte.json", "data/etat_collectes.json", "data/journal_collecte.json", "data/empreintes-publication.json",
    "data/presidentielle-2027/candidats.json", "docs/schema_acteurs.md", "docs/schema_dossiers.md",
    "mono/scripts/deputes.json", "mono/scripts/noms-communes.json", "mono/scripts/projets.json", "mono/data/index.json",
  ]), []);
});

test("tout code est refuse : application, workflows, outils, scripts, skills, invariants", () => {
  const code = ["mono/apps/mobile/src/lib/donnees.ts", "mono/apps/mobile/scripts/miroir-donnees.mjs", ".github/workflows/collecte.yml",
    "outils/pipeline.sh", "outils/collecte.py", "mono/scripts/extract-html.js", "mono/scripts/garde-commit-bot.mjs", "mono/packages/data-utils/src/client.js",
    ".claude/invariants.sha256", "CLAUDE.md", "data/evenements/fait.md", "mono/apps/mobile/public/sw.js", "data/../mono/apps/x.ts", "docs/schema_x.md/../../outils/y.sh"];
  assert.deepEqual(horsListe(code), code);
});

test("en ligne de commande : code 1 et la liste des chemins refuses, code 0 sinon", () => {
  const ko = spawnSync(process.execPath, [SCRIPT], { input: "data/journal_collecte.json\nmono/apps/mobile/src/x.ts\n", encoding: "utf8" });
  assert.equal(ko.status, 1); assert.match(ko.stdout + ko.stderr, /mono\/apps\/mobile\/src\/x\.ts/);
  const ok = spawnSync(process.execPath, [SCRIPT], { input: "data/journal_collecte.json\n\n", encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
});

/* 28/12/2026 : #333 a corrigé la licence dans le bloc du RNE sans refaire le découpage. La collecte suivante l'a refait, le bot a refusé
   site_donnees/rne/socle.json, et rien n'a été publié. Un bloc modifié à la main se découpe dans la même PR (outils/decouper.py). */
test("le découpage enregistré suit le bloc du fichier autonome : sinon la prochaine collecte est refusée", async () => {
  const { readFileSync } = await import("node:fs"), lire = f => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
  const bloc = JSON.parse(/window\.REPERE_RNE = (\{.*\});?\n/.exec(lire("app_repere_v18_20.html"))[1]);
  assert.deepEqual(JSON.parse(lire("site_donnees/rne/socle.json")).meta, bloc.meta, "lancer python3 outils/decouper.py app_repere_v18_20.html site_donnees");
});
