/* INTEGRITE COTE CLIENT (01/12/2026, mega-patch securite, lot A, couche 3).
 * Le client (site et telephone) lit /data/empreintes.json et refuse tout fichier dont l'empreinte differe :
 * jamais affiche, jamais garde sur l'appareil. Une copie verifiee deja gardee est servie a la place, marquee
 * « publication precedente » (invariant 9). Manifeste absent ou illisible : la verification est impossible, le
 * fichier est servi comme avant (publications anterieures au 01/12/2026) — limite ecrite, pas arrondie. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { chargerIndex, chargerDepartement, chargerProjets, ETATS, nouvelleSessionPourTest } from "../packages/data-utils/src/client.js";
import { magasin, configurerStockage } from "../packages/data-utils/src/store.js";

const disque = new Map();
configurerStockage({
  async lire(c) { return disque.has(c) ? structuredClone(disque.get(c)) : undefined; },
  async ecrire(c, v) { disque.set(c, structuredClone(v)); },
  async cles() { return [...disque.keys()]; },
  async vider() { disque.clear(); },
});
const h = t => createHash("sha256").update(Buffer.from(t, "utf8")).digest("hex");
let fichiers = {}, manifesteServi = null;
const appels = [];
globalThis.fetch = async url => {
  appels.push(url);
  const json = t => ({ status: 200, ok: true, headers: { get: k => (k.toLowerCase() === "content-type" ? "application/json" : null) }, text: async () => t, json: async () => JSON.parse(t) });
  if (url === "/data/empreintes.json") {
    if (manifesteServi === null) return { status: 404, ok: false, headers: { get: () => "text/html" }, text: async () => "" };
    return json(JSON.stringify(manifesteServi));
  }
  if (url in fichiers) return json(fichiers[url]);
  throw new TypeError("fetch failed");
};
const index = gen => JSON.stringify({ v: 1, genere_le: gen.slice(0, 10), build: { construit_le: gen }, departements: [{ code: "77" }] });
const dep = maire => JSON.stringify({ d: "77", communes: { "77284": { nom: "Meaux", maire: { nom: maire } } } });
const publier = (gen, maire) => {
  fichiers = { "/data/index.json": index(gen), "/data/departments/77.json": dep(maire) };
  manifesteServi = { v: 1, algorithme: "sha256", fichiers: { "index.json": h(fichiers["/data/index.json"]), "departments/77.json": h(fichiers["/data/departments/77.json"]) } };
};
async function rouvrir() { nouvelleSessionPourTest(); appels.length = 0; }

test("fichier conforme au manifeste : servi et garde", async () => {
  await magasin.vider(); await rouvrir();
  publier("2026-12-01T05:00:00Z", "A");
  await chargerIndex();
  const d = await chargerDepartement("77");
  assert.equal(d.etat, ETATS.SERVI); assert.equal(d.depuis, "reseau");
  assert.equal(d.donnees.communes["77284"].maire.nom, "A");
  assert.equal(appels.filter(u => u === "/data/empreintes.json").length, 1, "le manifeste est lu une fois par session");
  assert.ok(appels.indexOf("/data/empreintes.json") > appels.indexOf("/data/index.json"), "jamais avant le premier fichier de donnees (premier ecran)");
});

test("fichier altere, copie verifiee gardee : la copie est servie, marquee, et le faux n'est jamais garde", async () => {
  await rouvrir();
  publier("2026-12-02T05:00:00Z", "A");
  fichiers["/data/departments/77.json"] = dep("FALSIFIE");          /* manifeste inchange : le fichier ne correspond plus */
  await chargerIndex();
  const d = await chargerDepartement("77");
  assert.equal(d.donnees.communes["77284"].maire.nom, "A", "le maire falsifie ne s'affiche pas");
  assert.equal(d.perime, true, "la copie gardee est annoncee comme publication precedente");
  assert.match(d.raison, /empreinte/);
  assert.equal(disque.get("dep:77").communes["77284"].maire.nom, "A", "le faux n'a pas remplace la copie sur l'appareil");
});

test("fichier altere, rien de garde : etat INVALIDE, aucune donnee", async () => {
  await magasin.vider(); await rouvrir();
  publier("2026-12-03T05:00:00Z", "A");
  fichiers["/data/departments/77.json"] = dep("FALSIFIE");
  await chargerIndex();
  const d = await chargerDepartement("77");
  assert.equal(d.etat, ETATS.INVALIDE); assert.equal(d.donnees, null);
});

test("fichier absent du manifeste : refuse", async () => {
  await magasin.vider(); await rouvrir();
  publier("2026-12-04T05:00:00Z", "A");
  delete manifesteServi.fichiers["departments/77.json"];
  await chargerIndex();
  assert.equal((await chargerDepartement("77")).etat, ETATS.INVALIDE);
});

test("manifeste perime dans la session (nouvelle publication) : relu une fois, puis le fichier passe", async () => {
  await magasin.vider(); await rouvrir();
  publier("2026-12-06T05:00:00Z", "C");
  await chargerIndex();
  await chargerDepartement("77");                                    /* manifeste « C » lu et garde en memoire */
  const projets = JSON.stringify({ v: 1, d: "77", communes: {} });  /* publie apres, avec un nouveau manifeste */
  fichiers["/data/projets/77.json"] = projets;
  manifesteServi = { ...manifesteServi, fichiers: { ...manifesteServi.fichiers, "projets/77.json": h(projets) } };
  const p = await chargerProjets("77");
  assert.equal(p.etat, ETATS.SERVI);
  assert.equal(appels.filter(u => u === "/data/empreintes.json").length, 2, "relu une seule fois apres l'ecart");
});

test("manifeste absent (publication anterieure au 01/12/2026) : verification impossible, fichier servi comme avant", async () => {
  await magasin.vider(); await rouvrir();
  publier("2026-12-07T05:00:00Z", "A"); manifesteServi = null;
  await chargerIndex();
  const d = await chargerDepartement("77");
  assert.equal(d.etat, ETATS.SERVI); assert.equal(d.donnees.communes["77284"].maire.nom, "A");
});
