/* L'ouverture sur le web (23/12/2026) : l'écran écrit dans la page, l'ordre des demandes, et l'avance lue une seule fois. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { codesDesEcrans, ouvrirVite, scriptOuverture, TEINTES } from "../apps/mobile/scripts/ouverture-web.mjs";
import { empreintesScripts } from "../apps/mobile/scripts/cloudflare.mjs";

const H = "0".repeat(32), js = n => `/_expo/static/js/web/${n}-${H}.js`;
const FICHIERS = [js("entry"), js("index"), js("outils"), js("_layout"), js("double"), js("double").replace("0", "1"),
  ...["400Regular", "500Medium", "600SemiBold", "700Bold"].map(p => `/assets/vendor/inter/Inter_${p}.${H}.woff2`)];
const HTML = `<html><head></head><body><noscript>Sans JavaScript.</noscript><div id="root"></div><script src="${js("entry")}" defer></script></body></html>`;
const PAGE = ouvrirVite(HTML, { fichiers: FICHIERS, ecrans: ["/outils", "/double"] });

/* Exécute le script écrit dans la page, avec un faux navigateur. */
function jouer({ chemin = "/", garde = null } = {}) {
  const liens = [], demandes = [], ecrits = [];
  const monde = {
    location: { pathname: chemin }, globalThis: {},
    document: { head: { appendChild: l => liens.push(l) }, createElement: () => ({ quand: {}, addEventListener(e, f) { this.quand[e] = f; } }) },
    localStorage: { getItem: () => garde, setItem: (...a) => ecrits.push(a), removeItem: (...a) => ecrits.push(a) },
    fetch: u => { demandes.push(u); return Promise.reject(new Error("hors ligne")); },
  };
  new Function(...Object.keys(monde), PAGE.match(/<script>(\(function[\s\S]*?)<\/script>/)[1])(...Object.values(monde));
  const avant = { liens: liens.map(l => l.href), demandes: [...demandes] };
  liens[0]?.quand.load(); liens[0]?.quand.error();
  return { avant, liens: liens.map(l => l.href), demandes, ecrits };
}

test("l'écran d'ouverture est dans la page, aux teintes de la palette, et s'efface sans JavaScript", () => {
  assert.match(PAGE, /<div id="ouverture">[\s\S]*La vie publique, près de chez vous\./);
  assert.match(PAGE, /<noscript><style>#ouverture\{display:none!important\}/);
  /* Lue comme un texte : l'importer exigerait les paquets de l'application, que l'epreuve et la collecte n'installent pas. */
  const bloc = readFileSync(new URL("../apps/mobile/src/lib/palette.ts", import.meta.url), "utf8").match(/NEUTRES_SOMBRE: Neutres = \{([\s\S]*?)\}/)[1];
  const n = Object.fromEntries([...bloc.matchAll(/(\w+): "(#\w+)"/g)].map(m => [m[1], m[2]]));
  assert.deepEqual(TEINTES, { sol: n.sol, encre: n.encre, sourd: n.sourd });
  assert.equal(ouvrirVite(PAGE, { fichiers: FICHIERS, ecrans: [] }), PAGE, "deux passages ne le doublent pas");
  assert.throws(() => ouvrirVite(HTML, { fichiers: FICHIERS.slice(0, 5), ecrans: [] }), /0 police/);
  assert.equal(empreintesScripts(PAGE).length, 1, "un script écrit, une empreinte dans la politique de contenu");
});

test("l'ordre : le code principal seul, puis le reste, une seule fois", () => {
  const r = jouer({ garde: JSON.stringify({ d: "77", c: "77288" }) });
  assert.deepEqual(r.avant, { liens: [js("entry")], demandes: [] });
  assert.ok(r.liens.includes(js("index")) && r.liens.filter(l => /woff2$/.test(l)).length === 4);
  assert.equal(r.demandes.filter(u => u === "/data/departments/77.json").length, 1);
});

test("invariant 2 : le département seul dans les adresses, jamais la commune, rien d'écrit", () => {
  const r = jouer({ garde: JSON.stringify({ d: "77", c: "77288" }) });
  assert.ok(![...r.demandes, ...r.liens].some(u => u.includes("77288")));
  assert.deepEqual(r.ecrits, []);
  for (const garde of [null, "pas du json", '{"d":"../secret"}', '{"d":77}']) assert.ok(!jouer({ garde }).demandes.some(u => u.includes("departments")), String(garde));
  assert.deepEqual(jouer({ chemin: "/outils" }).demandes, ["/data/index.json"], "sans commune, hors accueil : l'index seul");
  assert.ok(jouer({ chemin: "/outils/" }).liens.includes(js("outils")));
});

test("deux fichiers de même nom : on ne devine pas", () => { assert.deepEqual(codesDesEcrans(FICHIERS, ["/double"]).ecrans, { "/": js("index") }); });

test("l'avance sert une fois, avec les contrôles du client ; en échec, la demande ordinaire part", async () => {
  const { chargerCommunesBeta, chargerDeputes, configurerBase } = await import("../packages/data-utils/src/client.js");
  configurerBase("/data");
  const vrai = globalThis.fetch, appels = [];
  const rep = o => new Response(JSON.stringify(o), { headers: { "content-type": "application/json" } });
  globalThis.fetch = async u => { appels.push(String(u)); return /empreintes/.test(u) ? new Response("", { status: 404 }) : rep({ v: 1, deReseau: true }); };
  globalThis.repereAvance = { "/data/communes-beta.json": Promise.resolve(rep({ v: 1, communes: { 77288: "Melun" } })), "/data/deputes.json": Promise.reject(new Error("coupée")) };
  globalThis.repereAvance["/data/deputes.json"].catch(() => {});
  try {
    await chargerCommunesBeta(); await chargerDeputes();
    assert.ok(!appels.some(u => u.includes("communes-beta")), "l'avance a servi");
    assert.ok(appels.some(u => u.includes("deputes.json")), "avance en échec : demande ordinaire");
    assert.deepEqual(Object.keys(globalThis.repereAvance), [], "consommée");
  } finally { globalThis.fetch = vrai; delete globalThis.repereAvance; }
});
