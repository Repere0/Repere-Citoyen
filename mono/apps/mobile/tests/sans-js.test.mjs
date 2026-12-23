/* PAGES LISIBLES SANS JAVASCRIPT (ADR 0031, 23/12/2026) : titre, donnée sourcée, date ; et rien qu'on ne puisse tenir. */
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { avecSansJs, calendrier } from "../scripts/sans-js.mjs";
import { ecrireSeo } from "../scripts/seo.mjs";
import { preparer } from "../scripts/cloudflare.mjs";

const maintenant = new Date("2027-01-04T20:30:00Z"); /* 21 h 30 à Paris */
const agendaAN = { source: { producteur: "Assemblée nationale", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: "2027-01-04" },
  evenements: [
    { debut: "2027-01-04T15:00", titre: "Séance déjà passée", categorie: "Séance publique" },
    { debut: "2027-01-04T21:30", fin: "2027-01-05T00:00", titre: "Discussion de la proposition de loi visant à protéger <les> forêts", categorie: "Séance publique", description: "Également à l'ordre du jour : A ; B" },
    { debut: "2027-01-12T09:00", titre: "Questions orales", categorie: "Séance publique", lieu: "Hémicycle" },
    { debut: "2027-02-20T09:00", titre: "Trop loin", categorie: "Séance publique" }] };
const cal = { source: { producteur: "Sénat", licence: "non précisée par le Sénat", url: "https://www.senat.fr/agenda", releve_le: "2026-12-30" }, evenements: [{ debut: "2027-01-05T10:00", titre: "Audition", categorie: "Commission" }] };

test("calendrier : quatorze jours à venir, producteur, licence, dates de relevé et d'écriture", () => {
  const h = calendrier({ agendaAN, cal, maintenant });
  assert.match(h, /<h1>/);
  assert.match(h, /Page écrite le lundi 4 janvier 2027 à 21\u00a0h\u00a030, heure de Paris/);
  assert.match(h, /Lundi 4 janvier 2027[\s\S]*Mardi 5 janvier 2027[\s\S]*Mardi 12 janvier 2027/);
  assert.match(h, /Licence ouverte, relevé par Repère le 4 janvier 2027/);
  assert.match(h, /Agenda du Sénat, dernière mise à jour : 30 décembre 2026 \(il y a 5 jours\)/, "relevé ancien : dit");
  assert.match(h, /2 autres points à l.ordre du jour/);
  assert.doesNotMatch(h, /déjà passée|Trop loin/);
  assert.doesNotMatch(h, /<les>/, "le texte publié est échappé");
  assert.doesNotMatch(h, /aujourd'hui|<script|<img|https?:\/\/(?!www\.(assemblee-nationale|senat)\.fr)/i, "invariant 9, aucun script, aucune image, aucun autre site");
});

test("calendrier : agenda absent, dit et relié ; agendas vides, dits ; jamais une forme vide", () => {
  const h = calendrier({ agendaAN, cal: null, maintenant });
  assert.match(h, /L'agenda du Sénat n'était pas disponible quand cette page a été écrite\. <a href="https:\/\/www\.senat\.fr/);
  assert.match(calendrier({ agendaAN: { ...agendaAN, evenements: [] }, maintenant }), /Aucun rendez-vous publié/);
  const rien = calendrier({ maintenant });
  assert.doesNotMatch(rien, /Aucun rendez-vous publié/, "rien reçu n'est pas « rien de prévu »");
});

test("invariant 2 : aucune page ni adresse ne porte une commune ; les écrans servis gardent leur propre page", () => {
  const app = join(dirname(fileURLToPath(import.meta.url)), ".."), dist = mkdtempSync(join(tmpdir(), "sansjs-"));
  mkdirSync(join(dist, "data"));
  writeFileSync(join(dist, "data", "agenda-an.json"), JSON.stringify(agendaAN));
  writeFileSync(join(dist, "index.html"), '<html><head><title>x</title><meta name="description" content="x" /><meta property="og:title" content="x" /><meta property="og:description" content="x" /></head><body><noscript>JS</noscript><div id="root"></div></body></html>');
  ecrireSeo(dist, { adresse: "https://exemple.fr", jour: "2027-01-04" });
  preparer(app, dist);
  const regles = readFileSync(join(dist, "_redirects"), "utf8");
  assert.doesNotMatch(regles, /^\/a-venir|^\/finances/m, "une réécriture passerait devant la page (mesuré en production le 23/12/2026)");
  assert.match(regles, /^\/elu \/ 200$/m);
  assert.match(readFileSync(join(dist, "a-venir.html"), "utf8"), /<noscript><style>[\s\S]*Le calendrier du Parlement[\s\S]*<\/noscript><div id="root">/);
  assert.match(readFileSync(join(dist, "index.html"), "utf8"), /<noscript>JS<\/noscript>/, "l'accueil est inchangé");
  const plan = readFileSync(join(dist, "sitemap.xml"), "utf8");
  assert.doesNotMatch(regles + plan, /\/commune|melun|\b(75|77|78|9[1-5])\d{3}\b/i);
});

test("balise <noscript> absente : la construction échoue au lieu de publier une page illisible", () => {
  assert.throws(() => avecSansJs("<html></html>", "x"), /noscript/);
});
