/* CALENDRIER : LA CATÉGORIE RÉELLE (porteur, 29/12/2026, défaut de vérité). Le flux du Sénat range « Travaux des commissions
 * semaine de contrôle » sous « Séance publique » ; l'écran affichait « Sénat · Séance publique » sous ce titre, et ce créneau
 * comptait comme une séance publique. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { categorieReelle, regrouperParJour } from "../../../packages/core/src/calendrier.js";

test("un créneau « Travaux des commissions » n'est pas une séance publique", () => {
  const e = { titre: "Travaux des commissions semaine de contrôle", debut: "2027-01-05T14:00", categorie: "Séance publique", institution: "Sénat" };
  assert.equal(categorieReelle(e), "Travaux des commissions");
  assert.equal(regrouperParJour([e])[0].categorie, "Travaux des commissions");
});

test("une vraie séance publique garde sa catégorie, une catégorie absente reste absente", () => {
  assert.equal(categorieReelle({ titre: "Projet de loi de finances pour 2027", categorie: "Séance publique" }), "Séance publique");
  assert.equal(categorieReelle({ titre: "Travaux des commissions", categorie: "Commission" }), "Commission");
  assert.equal(categorieReelle({ titre: "x", categorie: null }), null);
});
