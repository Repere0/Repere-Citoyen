/* LA PROVENANCE DE CHAQUE FAMILLE, À CÔTÉ DES DONNÉES (28/12/2026) : présence, champs, comptes, anomalies de volume. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { LIGNES, NOM, anomalie, lignage, resume, versionPrecedente } from "../scripts/lignage.mjs";
import { REGISTRE, SANS_DELAI, etatDonnees } from "../scripts/etat-donnees.mjs";
import { sha256 } from "../scripts/empreintes.mjs";
import { statutFamille } from "../packages/core/src/etat-donnees.js";

const J = "2026-12-28", jour = n => new Date(Date.parse(J) - n * 864e5).toISOString().slice(0, 10);
const F = { "sites-etat.json": { source: { producteur: "SIG", licence: "Licence Ouverte 2.0", url: "https://x", maj: "2026-12-01" }, genere_le: J, sites: [1, 2, 3] },
  "rapports-publics/index.json": { source: { producteur: "DILA", licence: "L", url: "https://y" }, genere_le: J, annees: [2026] }, "rapports-publics/2026.json": { entrees: [1, 2] },
  "scrutins.json": { scrutins: [1] } };
const lire = f => { if (!(f in F)) throw Object.assign(new Error(f), { code: "ENOENT" }); return F[f]; };
const lister = p => Object.keys(F).filter(c => (p.endsWith("/") ? c.startsWith(p) : c === p));
const faire = plus => lignage({ lire, lister, empreinte: c => sha256(JSON.stringify(F[c])), version: () => "abc", aujourdhui: J, maintenant: J + "T06:00:00Z",
  etat: etatDonnees({ lire, volume: () => ({ fichiers: 1, octets: 1 }), aujourdhui: J }), ...plus });

test("chaque famille du registre dit ses scripts (qui existent) et ce qu'elle compte", () => {
  assert.deepEqual(REGISTRE.map(r => r.cle).filter(c => !LIGNES[c]), []);
  for (const [c, d] of Object.entries(LIGNES)) { assert.ok(d.unite && typeof d.compter === "function", c); for (const s of d.scripts) assert.ok(fs.existsSync(path.join("..", s)), `${c} : ${s} absent`); }
});

test("chaque famille publiée a sa provenance complète ; un compte impossible est inconnu, jamais zéro", () => {
  const l = faire();
  assert.deepEqual(Object.keys(l.familles).sort(), ["rapports-publics", "scrutins", "sites-etat"]);
  const s = l.familles["sites-etat"];
  assert.deepEqual([s.source_url, s.licence, s.collected_at, s.row_count, s.scripts[0].version, s.fichiers], ["https://x", "Licence Ouverte 2.0", J, 3, "abc", 1]);
  assert.match(s.checksum, /^[0-9a-f]{64}$/); assert.equal(l.familles["rapports-publics"].row_count, 2);
  assert.equal(l.familles.scrutins.row_count, null); assert.deepEqual(l.familles.scrutins.historique, []);
});

test("l'empreinte change si un fichier change, et pas autrement", () => {
  const a = faire().familles["rapports-publics"].checksum; assert.equal(faire().familles["rapports-publics"].checksum, a);
  assert.notEqual(faire({ empreinte: c => (c.endsWith("2026.json") ? "autre" : sha256(JSON.stringify(F[c]))) }).familles["rapports-publics"].checksum, a);
});

test("anomalie : au-delà de - 50 % ou + 200 %, contre la moyenne des 7 jours, trois relevés au moins", () => {
  const h = v => [1, 2, 3].map(n => [jour(n), v]);
  assert.equal(anomalie(37, h(100), J), "volume en chute de 63 % sur 7 jours"); assert.equal(anomalie(301, h(100), J), "volume en hausse de 201 % sur 7 jours");
  assert.equal(anomalie(50, h(100), J), null); assert.equal(anomalie(300, h(100), J), null);
  assert.equal(anomalie(1, h(100).slice(1), J), null, "deux relevés : rien n'est dit");
  assert.equal(anomalie(1, [8, 9, 10].map(n => [jour(n), 100]), J), null, "plus vieux que sept jours : hors calcul");
  assert.match(anomalie(null, h(100), J), /^aucune ligne lisible/); assert.equal(anomalie(null, [], J), null); assert.equal(anomalie(5, h(0), J), null);
});

test("l'historique se prolonge, un jour ne compte qu'une fois, quatorze relevés gardés", () => {
  const h = Array.from({ length: 20 }, (_, i) => [jour(20 - i), 10]);
  const s = faire({ precedent: { familles: { "sites-etat": { historique: [...h, [J, 999]] } } } }).familles["sites-etat"];
  assert.equal(s.historique.length, 14); assert.deepEqual(s.historique.at(-1), [J, 3]); assert.equal(s.anomalie, "volume en chute de 70 % sur 7 jours");
  assert.match(resume(faire({ precedent: { familles: { "sites-etat": { historique: h } } } })), /1 anomalie \(1 familles sur 3/);
});

test("la version de la veille n'est reprise que si le manifeste de Git la connaît", async () => {
  const b = Buffer.from('{"v":1}');
  assert.deepEqual(await versionPrecedente({ manifeste: { fichiers: { [NOM]: sha256(b) } }, lire: async () => b }), { v: 1 });
  await assert.rejects(versionPrecedente({ manifeste: { fichiers: { [NOM]: "0" } }, lire: async () => b }), /diffère/);
  await assert.rejects(versionPrecedente({ manifeste: { fichiers: {} }, lire: async () => b }), /aucune version/);
});

test("une famille disparue reste écrite, avec son historique et une anomalie ; les délégués intercommunaux comptent", () => {
  const h = [1, 2, 3].map(n => [jour(n), 100]), d = faire({ precedent: { familles: { mairies: { historique: h } } } }).familles.mairies;
  assert.deepEqual([d.fichiers, d.checksum, d.row_count, d.historique], [0, null, null, h]); assert.match(d.anomalie, /^aucune ligne lisible/);
  const dep = { "departments/77.json": { conseil_departemental: [1], communes: { a: { agglo: { delegues: [1, 2] } }, b: { agglo: null } } }, "elus-regions/11.json": { elus: [1] } };
  assert.equal(LIGNES["elus-locaux"].compter({ lire: f => dep[f], lister: p => Object.keys(dep).filter(c => c.startsWith(p)) }), 4);
});

test("une anomalie ne change pas le statut : la famille a bien été relevée à temps", () => {
  const etat = etatDonnees({ lire, volume: () => ({ fichiers: 1, octets: 1 }), aujourdhui: J, anomalies: { "sites-etat": "volume en chute de 63 % sur 7 jours" } });
  const f = etat.familles.find(x => x.cle === "sites-etat");
  assert.equal(f.anomalie, "volume en chute de 63 % sur 7 jours");
  assert.deepEqual([f.statut, f.raisons, statutFamille(f, J).statut], ["ok", [], "ok"]);
});

test("en ligne de commande : aucun fichier de données n'est touché, et la chaîne le lance sans pouvoir s'arrêter", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "lign-")), t = JSON.stringify(F["sites-etat.json"]); fs.writeFileSync(path.join(d, "sites-etat.json"), t);
  const r = spawnSync("node", ["scripts/lignage.mjs", d, J], { encoding: "utf8", env: { ...process.env, GITHUB_STEP_SUMMARY: "" } });
  assert.equal(r.status, 0, r.stderr); assert.deepEqual(fs.readdirSync(d).sort(), [NOM, "sites-etat.json"]); assert.equal(fs.readFileSync(path.join(d, "sites-etat.json"), "utf8"), t);
  const chaine = fs.readFileSync("../outils/pipeline.sh", "utf8");
  assert.match(chaine, /node scripts\/lignage\.mjs \.\/data \\\n\s+\|\| avertir/); assert.ok(chaine.indexOf("lignage.mjs") < chaine.indexOf("node scripts/etat-donnees.mjs"));
});

/* Les vraies données, quand elles sont là (après la chaîne) : tout fichier appartient à une famille ou à une exception écrite. */
test("données présentes : chaque famille publiée a sa ligne dans la provenance", { skip: !fs.existsSync(path.join("data", NOM)) }, () => {
  const l = JSON.parse(fs.readFileSync(path.join("data", NOM), "utf8")), tous = fs.readdirSync("data", { recursive: true }).map(c => String(c).split(path.sep).join("/")).filter(c => c.endsWith(".json"));
  const dans = (c, p) => (p.endsWith("/") ? c.startsWith(p) : c === p);
  for (const r of REGISTRE) if (tous.some(c => r.ou.some(p => dans(c, p)))) assert.ok(l.familles[r.cle]?.checksum, `${r.cle} : publiée sans provenance`);
  const connus = [...REGISTRE.flatMap(r => r.ou), ...Object.keys(SANS_DELAI)];
  const seuls = tous.filter(c => !connus.some(p => dans(c, p))); if (seuls.length) console.log("hors registre : " + seuls.join(", "));
});
