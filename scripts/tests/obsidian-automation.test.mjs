/* AUTOMATISATIONS DU COFFRE OBSIDIAN (porteur, 08/12/2026, branche feat/obsidian-automation).
 * Sans réseau ni gh : les fonctions pures des trois scripts, et leurs écritures dans un dossier temporaire.
 * Usage : node --test scripts/tests/ */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { noteDePR, ecrireNotes as ecrireDecisions } from "../sync-decision-log.mjs";
import { analyserFlux, noteDeVeille, ecrireVeille, lienAccepte } from "../veille-citoyenne.mjs";
import { notesPubliques, preparerWiki } from "../wiki/preparer-wiki.mjs";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "obsidian-"));

/* ---------- 1. Decision log ---------- */
const PR = { number: 86, title: "[Desktop] Refonte « finale » : thème \"clair\"", mergedAt: "2026-12-08T23:30:00Z", author: { login: "Repere0" }, url: "https://github.com/Repere0/Repere-Citoyen/pull/86" };

test("decision log : une note par PR fusionnée, nommée AAAA-MM-JJ-numero.md à l'heure de Paris", () => {
  const n = noteDePR(PR);
  /* 23 h 30 UTC le 8 = 00 h 30 le 9 à Paris (heure d'hiver) */
  assert.equal(n.fichier, "2026-12-09-86.md");
  assert.match(n.contenu, /^---\ntype: PR\nstatut: fusionnée\n/);
  assert.match(n.contenu, /\nnumero: 86\n/);
  assert.match(n.contenu, /\ndate: 2026-12-09\n/);
  assert.match(n.contenu, /\nauteur: "Repere0"\n/);
  assert.match(n.contenu, /\nlien: "https:\/\/github\.com\/Repere0\/Repere-Citoyen\/pull\/86"\n/);
  /* le titre vient de GitHub : guillemets échappés pour rester du YAML valide */
  assert.match(n.contenu, /\ntitre: "\[Desktop\] Refonte « finale » : thème \\"clair\\""\n/);
  assert.match(n.contenu, /\n# PR #86 — \[Desktop\] Refonte/);
});

test("decision log : une PR non fusionnée ne donne pas de note", () => {
  assert.equal(noteDePR({ ...PR, mergedAt: null }), null);
});

test("decision log : une note existante n'est jamais réécrite (idempotent)", () => {
  const d = tmp();
  assert.deepEqual(ecrireDecisions(d, [noteDePR(PR)]), ["2026-12-09-86.md"]);
  fs.appendFileSync(path.join(d, "2026-12-09-86.md"), "\nNote du porteur.\n");
  assert.deepEqual(ecrireDecisions(d, [noteDePR(PR)]), []);
  assert.match(fs.readFileSync(path.join(d, "2026-12-09-86.md"), "utf8"), /Note du porteur/);
});

/* ---------- 2. Veille citoyenne ---------- */
const RSS = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Publications</title>
<item><title><![CDATA[Projet de loi relatif à l'eau & aux rivières]]></title><link>http://www2.assemblee-nationale.fr/documents/notice/17/projets/pl0042/(index)/projets-loi</link><pubDate>Mon, 07 Dec 2026 10:00:00 +0100</pubDate></item>
<item><title>Rapport n&#176; 12 &quot;budget&quot;</title><link>https://www.assemblee-nationale.fr/dyn/17/rapports/r0012</link><pubDate>Tue, 08 Dec 2026 09:00:00 +0100</pubDate></item>
<item><title>Lien piégé</title><link>https://exemple.invalid/hameconnage</link><pubDate>Tue, 08 Dec 2026 09:00:00 +0100</pubDate></item>
</channel></rss>`;

test("veille : le flux RSS est lu (CDATA, entités), sans dépendance", () => {
  const items = analyserFlux(RSS);
  assert.equal(items.length, 3);
  assert.equal(items[0].titre, "Projet de loi relatif à l'eau & aux rivières");
  assert.equal(items[1].titre, "Rapport n° 12 \"budget\"");
  assert.equal(items[0].date, "2026-12-07");
});

test("veille : un titre piégé ne peut pas injecter de HTML dans une note (CodeQL, 08/12/2026)", () => {
  const xml = `<rss><channel><item><title><![CDATA[<scr<script>ipt>x</script>]]> &lt;script&gt;alert(1)&lt;/script&gt; &lt;img src=x onerror=alert(2)&gt;Texte &lt;script src=//x.invalid/a.js</title><link>https://www.assemblee-nationale.fr/x</link><pubDate>Tue, 08 Dec 2026 09:00:00 +0100</pubDate></item></channel></rss>`;
  const [it] = analyserFlux(xml);
  assert.doesNotMatch(it.titre, /<|>/, "aucun chevron ne survit");
  assert.match(it.titre, /Texte/);
  assert.doesNotMatch(noteDeVeille(it, "AN").contenu, /<script|<img/i);
});

test("veille : seuls les liens officiels (assemblee-nationale.fr, legifrance.gouv.fr) sont gardés", () => {
  assert.ok(lienAccepte("http://www2.assemblee-nationale.fr/documents/x"));
  assert.ok(lienAccepte("https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000001"));
  assert.ok(!lienAccepte("https://exemple.invalid/hameconnage"));
  assert.ok(!lienAccepte("https://assemblee-nationale.fr.exemple.invalid/x"));
  assert.ok(!lienAccepte("javascript:alert(1)"));
});

test("veille : une note « à traiter » par nouveau texte, jamais deux fois le même lien", () => {
  const d = tmp();
  const items = analyserFlux(RSS);
  const n = noteDeVeille(items[0], "Assemblée nationale — publications parlementaires");
  assert.match(n.contenu, /^---\ntype: veille\nstatut: à traiter\ndate: 2026-12-07\n/);
  assert.match(n.contenu, /\nlien: "http:\/\/www2\.assemblee-nationale\.fr\/documents\/notice\/17\/projets\/pl0042\/\(index\)\/projets-loi"\n/);
  assert.match(n.fichier, /^2026-12-07-projet-de-loi-relatif-a-l-eau-aux-rivieres\.md$/);
  const premiers = ecrireVeille(d, items, "AN");
  assert.equal(premiers.length, 2, "le lien piégé est écarté");
  assert.deepEqual(ecrireVeille(d, items, "AN"), [], "rien de nouveau au second passage");
});

/* ---------- 3. Wiki public ---------- */
test("wiki : seules les notes « public: true » de 02-Specs et 03-Retours sont publiées", () => {
  const coffre = tmp();
  const ecrire = (f, s) => { fs.mkdirSync(path.dirname(path.join(coffre, f)), { recursive: true }); fs.writeFileSync(path.join(coffre, f), s); };
  ecrire("02-Specs/2026-12-02-a.md", "---\npublic: true\n---\n# A\n");
  ecrire("02-Specs/2026-12-02-b.md", "---\npublic: false\n---\n# B\n");
  ecrire("02-Specs/2026-12-02-c.md", "# C sans frontmatter\n");
  ecrire("03-Retours/2026-12-02-T01-x.md", "---\ntype: retour\npublic: true\n---\n# R\n");
  ecrire("01-ADR/0001.md", "---\npublic: true\n---\n# hors périmètre\n");
  ecrire("00-Meta/Wiki-Accueil.md", "# Accueil du wiki\n");
  assert.deepEqual(notesPubliques(coffre).sort(), ["02-Specs/2026-12-02-a.md", "03-Retours/2026-12-02-T01-x.md"]);
  const sortie = tmp();
  preparerWiki(coffre, sortie);
  assert.ok(fs.existsSync(path.join(sortie, "index.md")), "l'accueil du wiki devient la page d'accueil");
  assert.ok(fs.existsSync(path.join(sortie, "02-Specs/2026-12-02-a.md")));
  assert.ok(!fs.existsSync(path.join(sortie, "02-Specs/2026-12-02-b.md")));
  assert.ok(!fs.existsSync(path.join(sortie, "01-ADR/0001.md")));
  assert.ok(fs.existsSync(path.join(sortie, ".vitepress/config.mjs")));
});
