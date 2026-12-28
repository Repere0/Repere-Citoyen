/* Référencement (26/11/2026) : pages par écran, robots.txt fermé hors production, sitemap. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PAGES, ecrireSeo, pageEcran, robots, sitemap } from "../scripts/seo.mjs";

const INDEX = `<html><head><title>Repère</title>\n<meta name="description" content="Qui décide chez vous.">\n<meta property="og:title" content="Repère" />\n<meta property="og:description" content="Qui décide chez vous." /></head><body></body></html>`;

test("une page par écran : titre, description et aperçu de lien propres, guillemets échappés", () => {
  const h = pageEcran(INDEX, { titre: "Où va l'argent", description: "Le budget \"officiel\"" });
  assert.match(h, /<title>Où va l'argent - Repère<\/title>/);
  assert.match(h, /<meta name="description" content="Le budget &quot;officiel&quot;" \/>/);
  assert.match(h, /og:description" content="Le budget &quot;officiel&quot;"/);
  assert.doesNotMatch(h, /Qui décide chez vous/);
  assert.throws(() => pageEcran("<html><title>x</title></html>", PAGES[0]), /meta description introuvable/);
});

test("robots.txt fermé sans adresse de production ; sitemap des écrans principaux", () => {
  assert.match(robots(""), /Disallow: \/\n/);
  assert.match(robots("https://repere-enq.pages.dev/"), /Allow: \/\nDisallow: \/data\/[\s\S]*Sitemap: https:\/\/repere-enq\.pages\.dev\/sitemap\.xml/);
  const x = sitemap("https://repere-enq.pages.dev", "2026-11-26");
  assert.equal((x.match(/<url>/g) || []).length, PAGES.length + 1);
  assert.match(x, /<loc>https:\/\/repere-enq\.pages\.dev\/finances<\/loc><lastmod>2026-11-26<\/lastmod>/);
  assert.doesNotMatch(x, /#|\d{5}/, "jamais une commune ni un code INSEE dans une adresse (invariant 2)");
});

test("au build : fichiers écrits ; un aperçu n'a pas de sitemap", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "seo-"));
  fs.writeFileSync(path.join(d, "index.html"), INDEX.replace("</head>", "</head><noscript>x</noscript>"));
  assert.deepEqual(ecrireSeo(d, { adresse: "", jour: "2026-11-26" }), { pages: PAGES.length, senateurs: 0, indexable: false });
  assert.ok(!fs.existsSync(path.join(d, "sitemap.xml")));
  assert.match(fs.readFileSync(path.join(d, "finances.html"), "utf8"), /<title>Budget de ma commune - Repère<\/title>/);
  ecrireSeo(d, { adresse: "https://repere-enq.pages.dev", jour: "2026-11-26" });
  assert.ok(fs.existsSync(path.join(d, "sitemap.xml")));
});

test("une page par écran (09/12/2026) : les balises de X suivent le titre et la description de l'écran", () => {
  const avecX = INDEX.replace("</head>", '<meta name="twitter:title" content="Repère - Accueil" />\n<meta name="twitter:description" content="Qui décide chez vous." /></head>');
  const h = pageEcran(avecX, { titre: "Le calendrier", description: "Les séances" });
  assert.match(h, /<meta name="twitter:title" content="Le calendrier - Repère" \/>/);
  assert.match(h, /<meta name="twitter:description" content="Les séances" \/>/);
  assert.doesNotMatch(h, /Repère - Accueil/);
});

test("chaque écran a son image d'aperçu, à jour, et son adresse ; sans adresse publique, aucune image (24/12/2026)", async () => {
  const { PAGES, pageEcran } = await import("../scripts/seo.mjs"), { injecterBalises } = await import("../scripts/pwa.mjs");
  const fs = await import("node:fs"), lire = c => fs.readFileSync(new URL(`../public/og/${c}`, import.meta.url));
  const textes = JSON.parse(lire("textes.json").toString());
  const app = JSON.parse(fs.readFileSync(new URL("../app.json", import.meta.url), "utf8"));
  const nu = '<html><head><meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" /><title>Repère</title><meta name="description" content="x" /></head><body></body></html>';
  const index = injecterBalises(nu, app);
  for (const p of PAGES) {
    assert.deepEqual(textes[p.chemin], [p.titre, p.pied], `${p.chemin} : refaire l'image (python3 outils/og_image.py --ecrans)`);
    const img = lire(`${p.chemin}.jpg`); assert.ok(img[0] === 0xff && img[1] === 0xd8 && img.length < 300_000, `${p.chemin} : JPEG de moins de 300 Ko`);
    const h = pageEcran(index, p), base = app.expo.extra.adressePublique.replace(/\/$/, "");
    for (const b of [`property="og:image" content="${base}/og/${p.chemin}.jpg"`, `name="twitter:image" content="${base}/og/${p.chemin}.jpg"`, `property="og:url" content="${base}/${p.chemin}"`, `name="twitter:card" content="summary_large_image"`])
      assert.ok(h.includes(b), `${p.chemin} : ${b}`);
    assert.ok(!h.includes("/og-image.jpg"), `${p.chemin} : plus d'image commune`);
  }
  assert.equal(Object.keys(textes).length, PAGES.length, "aucune image orpheline");
  const sans = pageEcran(index.replace(/<meta (property="og:(url|image)|name="twitter:image)[^>]*>/g, ""), PAGES[0]);
  assert.ok(!/og:image"|og:url/.test(sans));
});

test("les fiches (28/12/2026) : un aperçu à elles, sans nom ni image par élu, sans og:url, hors du plan", async () => {
  const { FICHES } = await import("../scripts/seo.mjs"), { injecterBalises } = await import("../scripts/pwa.mjs");
  const app = JSON.parse(fs.readFileSync(new URL("../app.json", import.meta.url), "utf8")), d = fs.mkdtempSync(path.join(os.tmpdir(), "seo-"));
  fs.writeFileSync(path.join(d, "index.html"), injecterBalises('<html><head><meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" /><title>Repère</title><meta name="description" content="x" /></head><body><noscript>JS</noscript></body></html>', app));
  ecrireSeo(d, { adresse: "https://repere-enq.pages.dev", jour: "2026-12-28" });
  assert.deepEqual(FICHES.map(f => f.fiche), ["elu", "annuaire-fiche", "senateur"]);
  for (const f of FICHES) {
    const h = fs.readFileSync(path.join(d, `${f.fiche}.html`), "utf8");
    assert.match(h, /<title>Fiche d'un/); assert.match(h, /property="og:title" content="Fiche d'un/); assert.match(h, /og:image" content="[^"]*\/og-image\.jpg"/);
    assert.doesNotMatch(h, /og:url/, f.fiche);
    assert.doesNotMatch(fs.readFileSync(path.join(d, "sitemap.xml"), "utf8"), new RegExp(`/${f.fiche}<`));
  }
});
