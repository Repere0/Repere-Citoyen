/* LES RÈGLES DES CARTES EN IMAGE (porteur, 25/12/2026). Le texte réellement dessiné est relu par apps/mobile/tests/partage-story-web.mjs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { defautsDeCarte } from "../packages/core/src/cartes.js";
const lu = f => readFileSync(new URL("../" + f, import.meta.url), "utf8"), SRC = "apps/mobile/src/";
const carte = (texte, plus = {}) => ({ source: "OFGL", dateSource: "2026-07-29", dateFait: 2025, textes: [texte], ...plus });

test("une carte complète et neutre passe", () => {
  for (const t of ["En 2025, Meaux a dépensé 2 123 € par habitant.", "Rénovation de la Ferme de Monsieur, classée au titre des monuments historiques", "Changement des portes de la mairie, du bureau du maire", "Aménagement de l'ensemble du quartier Renaissance",
    "Groupe scolaire Georges Méliès", "Premier tour de la présidentielle", "Explications de vote et vote par scrutin public sur le projet de loi de finances", "Audition sur les horizons de la recherche", "Réunion du groupe de travail sur l'eau"]) assert.deepEqual(defautsDeCarte(carte(t)), [], t);
});
test("sans source, sans date de source ou sans date du fait : refusée", () => {
  assert.deepEqual(defautsDeCarte(carte("Un fait.", { source: "" })), ["source absente"]);
  for (const d of [null, "", "juillet"]) assert.deepEqual(defautsDeCarte(carte("Un fait.", { dateSource: d })), ["date de la source absente"]);
  assert.deepEqual(defautsDeCarte(carte("Un fait.", { dateFait: "" })), ["date du fait absente"]);
});
test("un élu, un parti, un vote ou un mot orienté : refusée, et la raison est dite", () => {
  for (const [t, r] of [["Audition de M. Dupont", "nom d'élu"], ["Proposition de loi de Mme Élise Martin", "nom d'élu"], ["Le maire Jean Dupont inaugure la salle", "nom d'élu"], ["Un gymnase voulu par Jean DUPOND-MARTIN", "nom d'élu"],
    ["Journée réservée au groupe LFI", "parti"], ["Le Rassemblement National dépose un texte", "parti"], ["Niche du groupe Horizons", "parti"], ["Texte porté par Les Républicains", "parti"],
    ["Les députés ont voté la loi", "vote"], ["Le groupe a voté contre", "vote"], ["Pour : 359 · Contre : 1", "vote"], ["Il s'est abstenu", "vote"], ["Scrutin n° 8430", "vote"], ["Résultat du scrutin : adopté", "vote"],
    ["Enfin une école neuve", "ton"], ["Encore des travaux", "ton"], ["Le scandale de la piscine", "ton"]]) assert.ok(defautsDeCarte(carte(t), ["Jean Dupond-Martin"]).includes(r), `${t} : ${defautsDeCarte(carte(t))}`);
});
test("les faits d'histoire des communes et les intitulés réels : aucun mot interdit proposé", () => {
  const faits = [...lu(SRC + "lib/histoire-communes.ts").matchAll(/fait: "([^"]+)"/g)].map(m => m[1]); assert.ok(faits.length > 15);
  assert.deepEqual(faits.filter(f => defautsDeCarte(carte(f)).length), []);
  if (!existsSync(new URL("../data/projets", import.meta.url))) return;
  let total = 0, refus = 0; for (const f of readdirSync(new URL("../data/projets", import.meta.url))) for (const l of Object.values(JSON.parse(lu("data/projets/" + f)).communes)) for (const p of l) { total++; if (defautsDeCarte(carte(p.intitule)).length) refus++; }
  assert.ok(total > 1000 && refus / total < 0.005, `${refus} intitulés refusés sur ${total} : la règle frappe trop large`);
});
test("chaque bouton de carte déclare son contenu, et le contrôle décide avant l'affichage", () => {
  const fichiers = readdirSync(new URL("../" + SRC, import.meta.url), { recursive: true }).filter(f => f.endsWith(".tsx")).map(f => [f, lu(SRC + f)]);
  const poses = fichiers.flatMap(([f, t]) => [...t.matchAll(/<PartagerCarte [\s\S]*?\/>/g)].map(m => [f, m[0]]));
  assert.ok(poses.length >= 5, String(poses.length)); assert.deepEqual(poses.filter(([, t]) => !/controle=|\{\.\.\.carte\}/.test(t)).map(([f]) => f), []);
  assert.match(lu(SRC + "ui/partage/bouton-partage.tsx"), /if \(defautsDeCarte\(controle, noms\)\.length\) return null;/);
  /* Sept sujets (26/12/2026 : le quiz est sorti, le résumé d'une commune et un mot du dictionnaire sont entrés, ADR 0044), pas un de plus : une nouvelle carte passe par une décision du porteur. */
  assert.deepEqual(poses.map(([f]) => f).sort(), ["app/(onglets)/a-venir.tsx", "app/dictionnaire.tsx", "app/elections.tsx", "app/repere-du-jour.tsx", "ui/partage/partage-budget.tsx", "ui/partage/partage-commune.tsx", "ui/projets-aides.tsx"]);
  /* Couleurs : les neutres de la carte et la jauge du budget, jamais un groupe politique. */
  for (const f of readdirSync(new URL("../" + SRC + "ui/partage/variantes", import.meta.url))) assert.doesNotMatch(lu(SRC + "ui/partage/variantes/" + f), /groupe[A-Z]|couleurGroupe|BadgeGroupe|VOTES?_|emeraude|corail/i, f);
});
