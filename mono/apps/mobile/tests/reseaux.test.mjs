/* LIENS VERS LES RÉSEAUX DE REPÈRE (28/11/2026, porteur). Règles :
 * - une seule source, app.json (expo.extra.reseaux) ; une adresse vide ou invalide n'affiche rien (doctrine du vide :
 *   jamais un lien mort devant les testeurs) ;
 * - https seulement, sur le domaine du réseau (Instagram, X, LinkedIn), sans paramètre ni ancre : aucun suivi ;
 * - un ordre fixe, et un nom accessible explicite qui dit que le lien ouvre un site externe. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const { reseauxValides } = await import("../src/lib/reseaux-regle.ts");

test("réseaux — une adresse valide par réseau, dans l'ordre Instagram, X, LinkedIn", () => {
  const r = reseauxValides({ linkedin: "https://www.linkedin.com/company/repere", instagram: "https://www.instagram.com/repere", x: "https://x.com/repere" });
  assert.deepEqual(r.map(x => x.cle), ["instagram", "x", "linkedin"]);
  assert.equal(r[0].etiquette, "Repère sur Instagram, ouvre un site externe");
});

test("réseaux — rien de vide, rien d'invalide, rien qui suive", () => {
  assert.deepEqual(reseauxValides(undefined), []);
  assert.deepEqual(reseauxValides({ instagram: "", x: "  ", linkedin: null }), []);
  assert.deepEqual(reseauxValides({ instagram: "http://www.instagram.com/repere" }), [], "http refusé");
  assert.deepEqual(reseauxValides({ instagram: "https://instagram.com.exemple.fr/repere" }), [], "faux domaine refusé");
  assert.deepEqual(reseauxValides({ x: "https://x.com/repere?utm_source=repere" }), [], "paramètre de suivi refusé");
  assert.deepEqual(reseauxValides({ linkedin: "https://www.linkedin.com/company/repere#a" }), [], "ancre refusée");
  assert.deepEqual(reseauxValides({ x: "https://twitter.com/repere" }).map(r => r.cle), ["x"], "l'ancien domaine de X est accepté");
  assert.deepEqual(reseauxValides({ facebook: "https://facebook.com/repere" }), [], "un réseau non décidé n'apparaît pas");
});

test("réseaux — app.json porte la clé, et aucune adresse de réseau n'est écrite en dur ailleurs dans l'application", () => {
  const app = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "..", "app.json"), "utf8"));
  assert.ok(app.expo.extra && "reseaux" in app.expo.extra, "expo.extra.reseaux manque dans app.json");
  const SRC = path.join(import.meta.dirname, "..", "src");
  const fichiers = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? fichiers(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []);
  const fautes = fichiers(SRC).filter(f => !/partage|story/.test(f) && /https:\/\/(www\.)?(instagram\.com|x\.com|twitter\.com|linkedin\.com)\//.test(fs.readFileSync(f, "utf8")));
  assert.deepEqual(fautes, []);
});
