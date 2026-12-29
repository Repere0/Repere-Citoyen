// Garde : le build web complete dist/data avec les fichiers publics absents, sans jamais casser le build.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { miroir, FICHIERS, verdictMiroir, photosDuSenat } from "../scripts/miroir-donnees.mjs";
import { sha256 } from "../../../scripts/empreintes.mjs";

const faux = serveur => async url => {
  const chemin = url.split("/data/")[1];
  if (chemin in serveur) { const v = serveur[chemin]; return { ok: true, status: 200, text: async () => v }; }
  return { ok: false, status: 404, text: async () => "" };
};
const dossier = () => { const d = mkdtempSync(join(tmpdir(), "miroir-")); mkdirSync(join(d, "departments")); writeFileSync(join(d, "departments", "77.json"), "{}"); return d; };

test("copie les fichiers absents, les lots jusqu'au premier 404, et ne touche pas à l'existant", async () => {
  const d = dossier(); writeFileSync(join(d, "agenda-an.json"), '{"local":1}');
  const serveur = { "scrutins-index.json": '{"a":1}', "agenda-an.json": '{"distant":1}', "photos-elus/77.json": "{}",
    "scrutins-details/0000.json": "[]", "scrutins-details/0001.json": "[]", "questions-gouvernement/0000.json": "[]" };
  const b = await miroir(d, { attente: 0, fetchFn: faux(serveur) });
  assert.ok(existsSync(join(d, "scrutins-index.json")));
  assert.ok(existsSync(join(d, "scrutins-details/0001.json")) && !existsSync(join(d, "scrutins-details/0002.json")));
  assert.equal(readFileSync(join(d, "agenda-an.json"), "utf8"), '{"local":1}');
  assert.ok(b.manquants.some(m => m.startsWith("deputes-groupes.json")));
});

test("réseau coupé ou page HTML servie en 200 : pas d'exception, pas de fichier invalide posé", async () => {
  const d = dossier();
  const b1 = await miroir(d, { attente: 0, fetchFn: async () => { throw new Error("offline"); } });
  assert.equal(b1.copies.length, 0); assert.ok(b1.manquants.length >= FICHIERS.length);
  const b2 = await miroir(d, { attente: 0, fetchFn: async () => ({ ok: true, status: 200, text: async () => "<html>" }) });
  assert.equal(b2.copies.length, 0); assert.ok(!existsSync(join(d, "scrutins-index.json")));
});

test("verdict (23/11/2026) : Netlify injoignable bloque le build de production, un fichier absent non", async () => {
  const coupe = await miroir(dossier(), { attente: 0, fetchFn: async () => { throw new Error("offline"); } });
  assert.equal(verdictMiroir(coupe).bloquant, true, "réseau coupé : l'application partirait vide");
  const tout = Object.fromEntries(FICHIERS.map(f => [f, "{}"]));
  delete tout["agenda-an.json"];
  const unSeul = await miroir(dossier(), { attente: 0, fetchFn: faux(tout) });
  assert.equal(verdictMiroir(unSeul).bloquant, false, "un seul fichier absent : doctrine du vide, le build continue");
  assert.deepEqual(verdictMiroir(unSeul).manquent, ["agenda-an.json"]);
});

/* INTEGRITE (01/12/2026, mega-patch securite, lot A). Le manifeste vient de Git (data/empreintes-publication.json,
   commite par le bot de collecte) : un jeton Netlify vole ne suffit plus a faire servir un vote falsifie. */
import { createHash } from "node:crypto";
const h = t => createHash("sha256").update(Buffer.from(t, "utf8")).digest("hex");

test("integrite : un fichier dont l'empreinte differe du manifeste de Git n'est jamais copie, et bloque le build", async () => {
  const d = dossier();
  const serveur = { "scrutins-index.json": '{"vrai":1}', "agenda-an.json": '{"falsifie":1}', "senateurs.json": "[]" };
  const m = { v: 1, algorithme: "sha256", fichiers: { "scrutins-index.json": h('{"vrai":1}'), "agenda-an.json": h('{"vrai":2}') } };
  const b = await miroir(d, { attente: 0, fetchFn: faux(serveur), manifeste: m });
  assert.ok(existsSync(join(d, "scrutins-index.json")), "le fichier conforme est copie");
  assert.ok(!existsSync(join(d, "agenda-an.json")), "le fichier falsifie n'est pas copie");
  assert.ok(!existsSync(join(d, "senateurs.json")), "un fichier absent du manifeste n'est pas copie");
  assert.deepEqual(b.alteres.map(a => a.chemin).sort(), ["agenda-an.json", "senateurs.json"]);
  assert.equal(verdictMiroir(b).bloquant, true, "un seul fichier altere suffit a bloquer la production");
});

test("integrite : tout conforme, rien d'altere, le verdict ne bloque pas pour l'integrite", async () => {
  const tout = Object.fromEntries(FICHIERS.map(f => [f, "{}"]));
  const m = { v: 1, algorithme: "sha256", fichiers: Object.fromEntries(FICHIERS.map(f => [f, h("{}")])) };
  const b = await miroir(dossier(), { attente: 0, fetchFn: faux(tout), manifeste: m });
  assert.equal(b.alteres.length, 0);
  assert.equal(verdictMiroir(b).bloquant, false);
});

test("integrite : le manifeste de Git est lu tel quel ; absent = null ; mal forme = erreur (jamais ignore)", async () => {
  const { chargerManifeste } = await import("../scripts/miroir-donnees.mjs");
  const d = mkdtempSync(join(tmpdir(), "manif-"));
  assert.equal(chargerManifeste(join(d, "absent.json")), null);
  writeFileSync(join(d, "ok.json"), JSON.stringify({ v: 1, algorithme: "sha256", fichiers: { "a.json": "0".repeat(64) } }));
  assert.equal(chargerManifeste(join(d, "ok.json")).fichiers["a.json"], "0".repeat(64));
  writeFileSync(join(d, "md5.json"), JSON.stringify({ v: 1, algorithme: "md5", fichiers: {} }));
  assert.throws(() => chargerManifeste(join(d, "md5.json")), /manifeste/);
  writeFileSync(join(d, "casse.json"), "{");
  assert.throws(() => chargerManifeste(join(d, "casse.json")), /manifeste/);
  writeFileSync(join(d, "vide.json"), JSON.stringify({ v: 1, algorithme: "sha256", fichiers: {} }));
  assert.throws(() => chargerManifeste(join(d, "vide.json")), /manifeste/);
});

/* LA PRODUCTION PUBLIE CE QUE LA COLLECTE A PUBLIE (02/12/2026, porteur : option A).
   Mesure : le build Cloudflare refait l'extraction SANS les relevés de la nuit (maires.json, comptes-communes.json,
   elus-locaux.json : produits par la collecte, ignorés par git). Le journal le disait (« maires.json absent : les
   maires restent ceux du bloc fige ») depuis au moins le 28/11, et le miroir ne copiait que les fichiers ABSENTS :
   index.json, departments/* et elus-regions/* partaient donc du bloc figé au 11/08. Désormais, avec le manifeste de
   Git, tout fichier local dont l'empreinte diffère du manifeste est REMPLACÉ par celui de Netlify, vérifié. */
test("collecte : un fichier extrait localement qui diffère du manifeste est remplacé par celui de Netlify, vérifié", async () => {
  const d = dossier();
  writeFileSync(join(d, "index.json"), '{"bloc":"11/08"}');
  writeFileSync(join(d, "departments", "77.json"), '{"bloc":1}');
  writeFileSync(join(d, "local-seulement.json"), '{"x":1}');
  const serveur = { "index.json": '{"releve":"20/11"}', "departments/77.json": '{"releve":1}' };
  const m = { v: 1, algorithme: "sha256", fichiers: { "index.json": h('{"releve":"20/11"}'), "departments/77.json": h('{"releve":1}') } };
  const b = await miroir(d, { attente: 0, fetchFn: faux(serveur), manifeste: m });
  assert.equal(readFileSync(join(d, "index.json"), "utf8"), '{"releve":"20/11"}', "l'index de la collecte remplace celui du bloc");
  assert.equal(readFileSync(join(d, "departments", "77.json"), "utf8"), '{"releve":1}');
  assert.equal(readFileSync(join(d, "local-seulement.json"), "utf8"), '{"x":1}', "un fichier hors manifeste n'est pas touché");
  assert.deepEqual(b.remplaces.sort(), ["departments/77.json", "index.json"]);
  assert.deepEqual(b.perimes, []);
});

test("collecte : un fichier extrait qui ne peut pas être remplacé (absent ou falsifié chez Netlify) bloque la production", async () => {
  const d = dossier();
  writeFileSync(join(d, "index.json"), '{"bloc":"11/08"}');
  const m = { v: 1, algorithme: "sha256", fichiers: { "index.json": h('{"releve":"20/11"}'), "departments/77.json": h("{}") } };
  const absent = await miroir(d, { attente: 0, fetchFn: faux({}), manifeste: m });
  assert.equal(readFileSync(join(d, "index.json"), "utf8"), '{"bloc":"11/08"}');
  assert.deepEqual(absent.perimes.map(p => p.split(" ")[0]), ["index.json"], "departments/77.json est déjà conforme : rien à faire");
  assert.equal(verdictMiroir(absent).bloquant, true, "la production ne part pas avec un index du bloc figé");
  const faussee = await miroir(d, { attente: 0, fetchFn: faux({ "index.json": '{"faux":1}' }), manifeste: m });
  assert.equal(readFileSync(join(d, "index.json"), "utf8"), '{"bloc":"11/08"}', "un index falsifié n'est jamais posé");
  assert.equal(verdictMiroir(faussee).bloquant, true);
});

test("collecte : sans manifeste (poste local), rien n'est remplacé", async () => {
  const d = dossier(); writeFileSync(join(d, "index.json"), '{"bloc":1}');
  const b = await miroir(d, { attente: 0, fetchFn: faux({ "index.json": '{"releve":1}' }) });
  assert.equal(readFileSync(join(d, "index.json"), "utf8"), '{"bloc":1}');
  assert.deepEqual(b.remplaces, []);
});

test("garde finale : la production refuse un index sans la date des maires relevés, ou des fichiers non conformes au manifeste", async () => {
  const { conformite } = await import("../scripts/miroir-donnees.mjs");
  const d = dossier();
  writeFileSync(join(d, "departments", "77.json"), "{}");
  writeFileSync(join(d, "index.json"), JSON.stringify({ sources: { elus: { maj: "2026-08-11" } } }));
  const m = { v: 1, algorithme: "sha256", fichiers: { "departments/77.json": h("{}") } };
  const sansMaires = conformite(d, m);
  assert.match(sansMaires.erreurs.join(" "), /index\.json sans sources\.elus\.maires_maj/);
  assert.match(sansMaires.erreurs.join(" "), /index\.json : absent du manifeste/);
  const idx = JSON.stringify({ sources: { elus: { maj: "2026-08-11", maires_maj: "2026-11-20" } } });
  writeFileSync(join(d, "index.json"), idx);
  assert.deepEqual(conformite(d, { ...m, fichiers: { ...m.fichiers, "index.json": h(idx) } }).erreurs, []);
  writeFileSync(join(d, "departments", "77.json"), '{"autre":1}');
  assert.match(conformite(d, { ...m, fichiers: { ...m.fichiers, "index.json": h(idx) } }).erreurs.join(" "), /departments\/77\.json : empreinte differente/);
});

test("miroir : les travaux du Sénat sont pris d'après leur index, et seulement des chemins senat/…/*.json (16/12/2026)", async () => {
  const fs = await import("node:fs"); const os = await import("node:os"); const p = await import("node:path");
  const { travauxDuSenat } = await import("../scripts/miroir-donnees.mjs");
  const d = fs.mkdtempSync(p.join(os.tmpdir(), "senat-"));
  assert.deepEqual(travauxDuSenat(d), [], "sans index : rien");
  fs.mkdirSync(p.join(d, "senat/travaux"), { recursive: true });
  fs.writeFileSync(p.join(d, "senat/travaux/index.json"), JSON.stringify({ categories: [{ fichiers: ["senat/travaux/textes-2026.json", "../../etc/passwd", "https://ailleurs.example/x.json"] }], senateurs: ["11111A", "../x"] }));
  assert.deepEqual(travauxDuSenat(d), ["senat/travaux/textes-2026.json", "senat/senateurs/11111A.json"]);
});

/* 28/12/2026 : un fichier de rapports publics par année déclarée ; un index altéré ne fait rien télécharger d'autre. */
test("rapports publics : seules les années déclarées par l'index sont prises", async () => {
  const { rapportsPublics } = await import("../scripts/miroir-donnees.mjs");
  const d = mkdtempSync(join(tmpdir(), "miroir-rapports-"));
  assert.deepEqual(rapportsPublics(d), [], "sans index : rien");
  mkdirSync(join(d, "rapports-publics"), { recursive: true });
  writeFileSync(join(d, "rapports-publics/index.json"), JSON.stringify({ annees: [2026, "../../secret", 77288, 1994] }));
  assert.deepEqual(rapportsPublics(d), ["rapports-publics/2026.json", "rapports-publics/1994.json"]);
  assert.ok(FICHIERS.includes("rapports-publics/index.json"));
});

/* 16/12/2026 (chantier Sénat, condition 5) : une photo de sénateur par fichier, d'après l'index ; rien d'autre. */
test("photos du Sénat : seules les adresses senat/photos/<matricule>.json déclarées par l'index", () => {
  const d = mkdtempSync(join(tmpdir(), "miroir-photos-"));
  assert.deepEqual(photosDuSenat(d), [], "sans index : aucune photo demandée");
  mkdirSync(join(d, "senat/photos"), { recursive: true });
  writeFileSync(join(d, "senat/photos/index.json"), JSON.stringify({ matricules: ["19591F", "../../secret", "77288", "20032A"] }));
  assert.deepEqual(photosDuSenat(d), ["senat/photos/19591F.json", "senat/photos/20032A.json"]);
  writeFileSync(join(d, "senat/photos/index.json"), "{illisible");
  assert.deepEqual(photosDuSenat(d), [], "index illisible : aucune photo demandée");
  assert.ok(FICHIERS.includes("senat/photos/index.json") && !FICHIERS.includes("senat/photos.json"), "l'index des photos est pris, plus le fichier national");
});

test("miroir : les photos du Sénat déclarées par l'index sont copiées", async () => {
  const d = mkdtempSync(join(tmpdir(), "miroir-photos2-"));
  const servi = { "senat/photos/index.json": JSON.stringify({ matricules: ["19591F"] }), "senat/photos/19591F.json": '{"photo":1}' };
  const fetchFn = async u => { const c = Object.keys(servi).find(k => u.endsWith("/" + k)); return c ? { ok: true, status: 200, text: async () => servi[c] } : { ok: false, status: 404, text: async () => "" }; };
  await miroir(d, { base: "https://exemple.invalid", attente: 0, fetchFn });
  assert.ok(existsSync(join(d, "senat/photos/19591F.json")), "la photo déclarée est copiée");
});

/* 24/12/2026 : le déploiement de #122 a été refusé pour UN fichier sur 1 235 (« fetch failed »). Une coupure se retente ; une
   réponse du serveur (404) est une réponse, elle ne se retente pas. */
test("miroir : une coupure réseau se retente, un 404 jamais, une panne durable reste dite", async () => {
  const essayer = async reponses => { let n = 0; const d = mkdtempSync(join(tmpdir(), "miroir-"));
    const b = await miroir(d, { base: "http://x", attente: 0, fetchFn: async u => { if (!u.endsWith("/senateurs.json")) return { ok: false, status: 404 }; const r = reponses[Math.min(n++, reponses.length - 1)]; if (r === "coupure") throw new TypeError("fetch failed"); return r; } });
    return { n, copie: b.copies.includes("senateurs.json"), dit: b.manquants.find(m => m.startsWith("senateurs.json")) }; };
  const bon = { ok: true, status: 200, text: async () => "{}" };
  assert.deepEqual(await essayer(["coupure", "coupure", bon]), { n: 3, copie: true, dit: undefined });
  assert.deepEqual(await essayer([{ ok: false, status: 404 }]), { n: 1, copie: false, dit: "senateurs.json (404)" });
  assert.deepEqual(await essayer(["coupure"]), { n: 3, copie: false, dit: "senateurs.json (fetch failed)" });
  /* Site injoignable : les nouvelles tentatives sont comptées pour tout le miroir, sinon 1 200 attentes feraient une heure. */
  let appels = 0; const b = await miroir(mkdtempSync(join(tmpdir(), "miroir-")), { base: "http://x", attente: 0, fetchFn: async () => { appels++; throw new TypeError("fetch failed"); } });
  assert.ok(appels <= b.manquants.length + 20, `${appels} appels pour ${b.manquants.length} fichiers`);
});

/* 29/12/2026 : `deliberations/meta.json` et trois fichiers de photos étaient publiés par la collecte et jamais pris par la construction, faute d'une ligne dans
   une liste. La comparaison se fait sur le VRAI manifeste de Git : tout ce que la collecte publie doit arriver, sans liste à tenir. */
test("miroir : tout ce que la collecte a publié arrive (manifeste de Git, fichier par fichier)", async () => {
  const publies = Object.keys(JSON.parse(readFileSync(new URL("../../../../data/empreintes-publication.json", import.meta.url), "utf8")).fichiers);
  assert.ok(publies.length > 1000 && publies.includes("deliberations/meta.json"), `${publies.length} fichiers au manifeste`);
  const corps = "{}", d = mkdtempSync(join(tmpdir(), "miroir-tout-"));
  const manifeste = { v: 1, algorithme: "sha256", fichiers: Object.fromEntries(publies.map(f => [f, sha256(corps)])) };
  const b = await miroir(d, { manifeste, attente: 0, fetchFn: faux(Object.fromEntries(publies.map(f => [f, corps]))) });
  assert.deepEqual(publies.filter(f => !existsSync(join(d, f))), [], "publiés par la collecte, absents du site");
  assert.equal(b.alteres.length, 0);
});
