/* LE TÉLÉPHONE LIT SES DONNÉES SUR CLOUDFLARE (29/12/2026, backlog L). Trois choses doivent changer ensemble : l'adresse des
 * données (lib/donnees.ts), l'adresse publique (app.json) et ce que disent Confidentialité et les mentions légales. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const lire = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");

test("production Cloudflare — le téléphone lit les données sur l'hôte de l'adresse publique", () => {
  const prod = lire("src/lib/donnees.ts").match(/PRODUCTION = "([^"]+)"/)?.[1];
  const pub = JSON.parse(lire("app.json")).expo.extra.adressePublique.replace(/\/$/, "");
  assert.equal(prod, `${pub}/data`);
});

test("production Cloudflare — Confidentialité et mentions légales ne disent plus que le téléphone lit Netlify", () => {
  const conf = lire("src/app/confidentialite.tsx"), ml = lire("src/app/mentions-legales.tsx");
  assert.doesNotMatch(conf, /repereapp\.netlify\.app/);
  assert.match(conf, /repere-enq\.pages\.dev \(hébergement Cloudflare\)/);
  assert.match(ml, /role: "Application, sur le web et sur téléphone, et données qu'elle lit", nom: "Cloudflare/);
  assert.match(ml, /role: "Site web compagnon", nom: "Netlify/);
});
