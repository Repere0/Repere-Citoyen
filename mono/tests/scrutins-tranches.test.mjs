/* L'INDEX DES SCRUTINS, DÉCOUPÉ (porteur, 23/12/2026, #212 : 4,4 Mo lus sur téléphone pour montrer 16 lignes). Même règle que
   les questions écrites : la tête porte les plus récents, les tranches portent tout ; réunies, rien n'est perdu ni doublé. */
import test from "node:test";
import assert from "node:assert/strict";
import { decouperIndex } from "../scripts/decouper-index.mjs";
import * as client from "../packages/data-utils/src/client.js";
import { estDonneePublique } from "../packages/data-utils/src/store.js";
const source = { producteur: "ESSAI", licence: "Licence Ouverte 2.0", releve_le: "2026-12-23" };
const entier = { v: 2, source, total_publics: 12, taille_lot: 64, scrutins: Array.from({ length: 12 }, (_, i) => ({ n: String(i + 1), t: "t" + i, lot: 0 })) };

test("découpage : la tête a les derniers, les tranches redonnent tout dans l'ordre ; petit index : inchangé", () => {
  const { tete, tranches } = decouperIndex(entier, "scrutins", { recentes: 5, tranche: 5 });
  assert.equal(tete.tranches, 3); assert.equal(tete.total_publics, 12); assert.deepEqual(tete.scrutins, entier.scrutins.slice(-5));
  assert.deepEqual(tranches.flatMap(t => t.scrutins), entier.scrutins); assert.deepEqual(tranches.map(t => t.tranche), [0, 1, 2]);
  const petit = decouperIndex(entier, "scrutins", { recentes: 20, tranche: 5 });
  assert.deepEqual(petit, { tete: entier, tranches: [] });
});
test("lecture : la tête seule sur demande ; tout par défaut ; une tranche manquante est un échec, jamais une absence", async () => {
  const { tete, tranches } = decouperIndex(entier, "scrutins", { recentes: 5, tranche: 5 });
  const vus = []; let panne = true; const avant = globalThis.fetch;
  globalThis.fetch = async u => { const p = new URL(String(u)).pathname.replace(/^\/data\//, ""); vus.push(p);
    const x = p === "scrutins-index.json" ? tete : /^scrutins-tranches\/000(\d)/.test(p) && !(panne && p.includes("0001")) ? tranches[+/000(\d)/.exec(p)[1]] : null;
    return x ? new Response(JSON.stringify(x), { status: 200, headers: { "content-type": "application/json" } }) : new Response("", { status: 404 }); };
  try {
    client.configurerBase("https://essai.invalid/data"); client.nouvelleSessionPourTest();
    assert.equal((await client.chargerScrutinsIndex({ complet: false })).donnees.scrutins.length, 5);
    assert.ok(!vus.some(v => v.includes("tranches")));
    const rate = await client.chargerScrutinsIndex(); assert.equal(rate.donnees, null); assert.notEqual(rate.etat, client.ETATS.SERVI);
    panne = false; assert.deepEqual((await client.chargerScrutinsIndex()).donnees.scrutins, entier.scrutins);
  } finally { globalThis.fetch = avant; }
});
test("clé du magasin admise, adresse jamais devinée", () => {
  assert.ok(estDonneePublique("socle:SOIT:6", { v: 2, scrutins: [] }));
  assert.match(client.adresseScrutinsTranche(2), /\/scrutins-tranches\/0002\.json$/);
  for (const x of [null, "", -1, 1.5]) assert.throws(() => client.adresseScrutinsTranche(x), /invalide/);
});
