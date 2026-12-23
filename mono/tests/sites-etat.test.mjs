/* LES SITES DE L'ÉTAT (SIG, 22/12/2026) : seuls les sites utiles, vérifiés et décrits par la source entrent ; un doute exclut ;
   chaque ligne écartée l'est sous sa raison. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { lireCsv, trier, verifier, UTILES } from "../scripts/collecte-sites-etat.mjs";
const T = "label_site,visibility,description,id_type_site,deleted,parked";
const l = (site, { v = "True", d = "Une description", sup = "False", dort = "False" } = {}) => `${site},${v},"${d}",x,${sup},${dort}`;

test("tri : la liste d'utilité, et rien d'autre ; dormant, invisible, supprimé ou sans description écartés", () => {
  const [a, b, c, d, e] = UTILES;
  const L = lireCsv([T, l(a), l(b, { dort: "True" }), l(c, { v: "False" }), l(d, { d: "Non disponible" }), l(e, { sup: "True" }), l("inconnu.gouv.fr")].join("\n"));
  const { gardes, ecartes } = trier(L);
  assert.deepEqual(gardes, [{ site: a, description: "Une description", url: `https://${a}` }]);
  assert.deepEqual(ecartes, { "domaine dormant": 1, "non visible": 1, "sans description publiée": 1, "supprimé": 1, "hors de la liste d'utilité": 1 });
});
test("liste d'utilité : domaines .gouv.fr seulement, sans doublon, aucun déjà dans Outils", () => {
  assert.equal(new Set(UTILES).size, UTILES.length);
  for (const u of UTILES) assert.match(u, /^[a-z0-9.-]+\.gouv\.fr$/);
  const deja = JSON.parse(fs.readFileSync(new URL("../apps/mobile/src/lib/outils-citoyens.json", import.meta.url), "utf8")).outils.map(o => new URL(o.url_web).hostname.replace(/^www\./, ""));
  assert.deepEqual(UTILES.filter(u => deja.includes(u)), []);
});
test("adresse : https, réponse correcte, et l'arrivée reste en .gouv.fr ; le reste est exclu avec sa cause", async () => {
  const rep = { "a.gouv.fr": { ok: true, status: 200, url: "https://www.a.gouv.fr/accueil" }, "b.gouv.fr": { ok: false, status: 404, url: "https://b.gouv.fr/" }, "c.gouv.fr": { ok: true, status: 200, url: "https://parking.exemple.com/" }, "d.gouv.fr": { ok: true, status: 200, url: "http://d.gouv.fr/" } };
  const { bons, exclus } = await verifier(["a", "b", "c", "d", "e"].map(x => ({ site: `${x}.gouv.fr`, url: `https://${x}.gouv.fr`, description: "x" })), async u => { const r = rep[new URL(u).hostname]; if (!r) throw new Error("ETIMEDOUT"); return r; });
  assert.deepEqual(bons.map(x => x.site), ["a.gouv.fr"]);
  assert.deepEqual(Object.keys(exclus), ["b.gouv.fr", "c.gouv.fr", "d.gouv.fr", "e.gouv.fr"]);
  assert.match(exclus["b.gouv.fr"], /404/); assert.match(exclus["c.gouv.fr"], /parking/); assert.match(exclus["e.gouv.fr"], /ETIMEDOUT/);
});
test("une colonne renommée arrête la collecte en la nommant", () => { assert.throws(() => trier(lireCsv("site,visibility\na,True")), /label_site/); });

test("un site demandé que la source ne cite pas est nommé, jamais oublié en silence", () => {
  const { absents } = trier([["label_site", "description", "visibility", "parked", "deleted"], [UTILES[0], "Un service.", "True", "False", "False"]]);
  assert.deepEqual(absents, UTILES.slice(1));
});
