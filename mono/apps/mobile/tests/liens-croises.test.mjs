/* LIENS CROISÉS (porteur, 25/12/2026) : aucune destination morte, aucune page orpheline, et le bas de chaque fiche mène ailleurs.
 * Lu dans le code : les adresses littérales (`pathname: "/x"`, `push("/x")`, `chemin: "/x"`) contre les écrans qui existent. */
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const SRC = new URL("../src/", import.meta.url).pathname;
const lister = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? lister(p) : /\.(tsx?|json)$/.test(n) ? [p] : []; });
const ECRANS = lister(join(SRC, "app")).map(p => p.replace(join(SRC, "app"), "").split("/").filter(x => x !== "(onglets)").join("/").replace(/\.tsx$/, "")).filter(p => !/_layout|\+not-found/.test(p)) /* une adresse inconnue ne reçoit aucun lien, par nature */.map(p => p.replace(/\/index$/, "") || "/");
const textes = lister(SRC).map(p => [p, readFileSync(p, "utf8")]);
const NAV = /(?:push|navigate|replace)\(\s*"(\/[a-z0-9-]*)|pathname: "(\/[a-z0-9-]*)"|(?:chemin|href|vers|route|adresse)(?:=|:\s*)"(\/[a-z0-9-]*)["?#]/g;
const cites = textes.flatMap(([p, t]) => [...t.matchAll(NAV)].map(m => [m[1] || m[2] || m[3], p.replace(SRC, "")]));

test("chaque lien interne mène à un écran qui existe", () => {
  assert.ok(cites.length > 60, `le relevé des liens lit bien le code (${cites.length})`);
  const morts = cites.filter(([a, p]) => !ECRANS.includes(a) && !/^\/(data|og)/.test(a) && !/app\/_layout|pages\.ts/.test(p));
  assert.deepEqual(morts, []);
});
test("aucune page orpheline : chaque écran reçoit au moins un lien d'un autre", () => {
  /* Les onglets sont atteints par la barre ; /argent, /partager et /actus redirigent (liens déjà partagés) ; /dev-impact est un banc d'essai interne. */
  const HORS = ["/", "/chez-vous", "/qui-decide", "/finances", "/a-venir", "/outils", "/argent", "/partager", "/actus", "/dev-impact"];
  const orphelins = ECRANS.filter(e => !HORS.includes(e) && !textes.some(([p, t]) => !p.endsWith(`app${e}.tsx`) && !/app\/_layout\.tsx$|lib\/pages\.ts$|ui\/retour\.tsx$/.test(p) && new RegExp(`["'\`]${e}["'\`?#]`).test(t)));
  assert.deepEqual(orphelins, []);
});
test("le bas de chaque fiche propose au moins deux suites nommées", () => {
  for (const f of ["app/elu", "app/annuaire-fiche", "app/senateur", "app/groupe", "app/deliberations", "app/procedure", "ui/ecran-argent"]) {
    const t = readFileSync(join(SRC, f + ".tsx"), "utf8"), bloc = t.slice(t.indexOf("<VoirAussi"), t.indexOf("]} />", t.indexOf("<VoirAussi")));
    assert.ok(t.includes("<VoirAussi") && (bloc.match(/aller:/g) || []).length >= 2, f);
    assert.doesNotMatch(bloc, /Voir plus|En savoir plus|Cliquez/, f);
  }
});
