/* AUCUNE DONNÉE MALFORMÉE N'EST PUBLIÉE (28/12/2026, P0). Un champ renommé est refusé, la version précédente revient ; le champ rétabli, tout passe. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SCHEMAS } from "../scripts/schemas-donnees.mjs";
import { TOLERANCE, garder, juger, jugerDossier } from "../scripts/valider-donnees.mjs";
import { date, insee, nombre, url } from "../scripts/formes-donnees.mjs";
import { reprendre } from "../scripts/reprendre-publication.mjs";
import { sha256 } from "../scripts/empreintes.mjs";
import { REGISTRE, etatDonnees } from "../scripts/etat-donnees.mjs";

const J = "2026-12-28", S = { producteur: "P", licence: "L", url: "https://x.fr/a", releve_le: J };
const N = 600, cle = "rapports-deputes", F = "rapports-deputes.json";
const rapport = (i, change = {}) => ({ uid: `R${i}`, date: J, titre: "Titre", rapporteurs: ["PA1"], url: "https://x.fr/r", ...change });
/* `casser(i)` rend les champs changés de la ligne i. */
const fichier = (casser = () => ({}), releve_le = J) => ({ v: 1, genere_le: J, source: { ...S, releve_le }, rapports: Array.from({ length: N }, (_, i) => rapport(i, casser(i))) });
const RENOMME = () => ({ titre: undefined, title: "Titre" });
const schemas = { [cle]: SCHEMAS[cle] };
const dossier = contenu => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "schema-")); fs.writeFileSync(path.join(d, F), JSON.stringify(contenu)); return d; };
const lu = d => JSON.parse(fs.readFileSync(path.join(d, F), "utf8"));
const publication = contenu => { const t = Buffer.from(JSON.stringify(contenu)); return d => (famille, ou) => reprendre({ famille, ou, sortie: d, manifeste: { fichiers: { [F]: sha256(t) } }, lire: async () => t }); };
const hier = publication(fichier(undefined, "2026-12-27"));

test("champ renommé à la source : famille refusée, version d'hier reprise, l'état le dit ; champ rétabli : rien à signaler", async () => {
  const d = dossier(fichier(RENOMME)), r = await garder({ schemas, dossier: d, reprendre: hier(d) });
  assert.equal(r.code, 3); assert.equal(r.familles[cle].schema_fail, true); assert.match(r.familles[cle].refus[0], /600 ligne\(s\) hors format sur 600.*titre : texte non vide attendu, reçu absent/);
  assert.equal(lu(d).source.releve_le, "2026-12-27"); assert.equal(lu(d).rapports[0].titre, "Titre");
  const e = etatDonnees({ aujourdhui: J, volume: () => ({ fichiers: 1, octets: 1 }), lire: () => lu(d), schemas: { [cle]: { raison: "x", releve: r.familles[cle].reprise.releve } } }).familles.find(f => f.cle === cle);
  assert.equal(e.schema_fail, true); assert.equal(e.statut, "dégradé"); assert.match(e.raisons.join(), /version du 27 décembre 2026 gardée/);
  const sain = dossier(fichier()), ok = await garder({ schemas, dossier: sain, reprendre: () => assert.fail("rien à reprendre") });
  assert.equal(ok.code, 0); assert.equal(ok.familles[cle].schema_fail, undefined); assert.equal(lu(sain).source.releve_le, J);
});
test("reprise impossible, version précédente aussi fausse, ou fichiers communs : la publication s'arrête", async () => {
  for (const [nom, sch, rep] of [
    ["réseau", schemas, () => async () => { throw new Error("HTTP 500"); }],
    ["hier faux", schemas, publication(fichier(RENOMME))],
    ["commun", { [cle]: { ...SCHEMAS[cle], arret: true } }, hier],
  ]) { const d = dossier(fichier(RENOMME)), r = await garder({ schemas: sch, dossier: d, reprendre: rep(d) }); assert.equal(r.code, 1, nom); assert.ok(r.familles[cle].arret, nom); }
});
test("un arrêt n'est pas effacé par la reprise d'une autre famille", async () => {
  const d = dossier(fichier(RENOMME));
  assert.equal((await garder({ schemas: { commun: { ...SCHEMAS[cle], arret: true }, [cle]: SCHEMAS[cle] }, dossier: d, reprendre: hier(d) })).code, 1);
});
test("quelques lignes fausses avertissent ; au-delà de la tolérance, un fichier vidé, illisible ou sans date : refusé", () => {
  const j = o => juger(SCHEMAS[cle], { [F]: () => o }), limite = N * TOLERANCE;
  const peu = j(fichier(i => (i < limite ? { url: "n.c." } : {}))); assert.deepEqual(peu.refus, []); assert.equal(peu.avertissements.length, 1);
  assert.equal(j(fichier(i => (i <= limite ? { url: "n.c." } : {}))).refus.length, 1);
  assert.match(j({ ...fichier(), rapports: [] }).refus[0], /rapports : 0, attendu entre 500/);
  assert.match(j({ ...fichier(), source: { ...S, releve_le: "28/12/2026" } }).refus[0], /releve_le : date/);
  assert.match(juger(SCHEMAS[cle], { [F]: () => JSON.parse("<html>") }).refus[0], /illisible/);
  assert.match(juger(SCHEMAS.scrutins, { "scrutins-details/x.json": () => ({}) }).refus[0], /fichier sans schéma/);
});
test("aides et consultations : un bloc renommé est refusé, un bloc à null (source en panne) passe", () => {
  const bloc = { source: S, liste: [] }, j = o => juger(SCHEMAS["aides-consultations"], { "aides-consultations.json": () => ({ genere_le: J, ...o }) }).refus.length;
  assert.deepEqual([{ aides: bloc, consultations: null }, { aides_x: bloc, consultations: bloc }, { aides: bloc, consultations_x: bloc }].map(j), [0, 1, 1]);
});
test("une famille absente n'est pas malformée, sauf si le site ne peut pas s'en passer", () => {
  const r = jugerDossier(SCHEMAS, fs.mkdtempSync(path.join(os.tmpdir(), "vide-")));
  assert.deepEqual(Object.keys(r).filter(k => r[k].refus.length), ["sommaire", "communes"]);
});
test("les formes : dates réelles, codes INSEE corses et d'outre-mer, nombres écrits en texte", () => {
  const passe = (f, v) => { let ok = true; f(v, "", { ecart: () => { ok = false; } }); return ok; };
  assert.deepEqual(["2026-02-28", "2026-02-30", "2026-2-3", null].map(v => passe(date, v)), [true, false, false, false]);
  assert.deepEqual(["75056", "2A004", "97411", "2C004", "1001"].map(v => insee.test(v)), [true, true, true, false, false]);
  assert.deepEqual([197, "197", "", "n.c.", NaN].map(v => passe(nombre, v)), [true, true, false, false, false]);
  assert.deepEqual(["https://x.fr/a", "/a", ""].map(v => passe(url, v)), [true, false, false]);
});
test("chaque famille reprise est au tableau d'état sous le même nom ; la chaîne contrôle après les collectes, avant l'état et la construction", () => {
  const cles = REGISTRE.map(r => r.cle);
  for (const [k, s] of Object.entries(SCHEMAS)) { if (!s.arret) assert.ok(cles.includes(k), `${k} : le drapeau ne s'afficherait pas`); for (const [n, [min, max]] of Object.entries(s.volumes)) assert.ok(min <= max, `${k}.${n}`); }
  const chaine = fs.readFileSync(new URL("../../outils/pipeline.sh", import.meta.url), "utf8"), ou = t => { const i = chaine.indexOf(t); assert.ok(i > 0, t); return i; };
  const ici = ou("node scripts/valider-donnees.mjs ./data");
  for (const m of chaine.matchAll(/node scripts\/collecte-[\w-]+\.mjs/g)) assert.ok(m.index < ici, `${m[0]} écrit après le contrôle`);
  assert.ok(ici < ou("node scripts/couverture-idf.mjs") && ici < ou("node scripts/etat-donnees.mjs") && ici < ou("  pnpm build\n"));
  assert.match(chaine, /\[ -s "\$REPERE_SCHEMAS" \] \|\| schemas_rc=1/, "un contrôle qui n'a rien écrit ne vaut pas accord");
  assert.match(chaine, /\*\) echo "::error::schemas des donnees : publication bloquee[^\n]*exit 1 ;;/);
});
