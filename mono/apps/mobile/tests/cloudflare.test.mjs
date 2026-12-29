// Cloudflare Pages (12/11/2026) : les règles de routage sont déduites des écrans, jamais écrites à la main.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { routes, redirections, preparer } from "../scripts/cloudflare.mjs";

const app = join(dirname(fileURLToPath(import.meta.url)), "..");

test("chaque écran a son adresse : onglets à la racine, ni _layout ni l'accueil", () => {
  const r = routes(app);
  for (const attendu of ["/finances", "/qui-decide", "/a-venir", "/chez-vous", "/elu", "/vote", "/quiz", "/presidentielle-2027"]) assert.ok(r.includes(attendu), attendu);
  assert.ok(!r.some(x => /_layout|\(|index/.test(x)), r.join(" "));
  assert.ok(!r.includes("/"));
});

test("réécriture vers « / », jamais vers /index.html (Pages répond alors 308 et perd l'écran), avec et sans barre finale", () => {
  const t = redirections(["/finances"]);
  assert.equal(t, "/finances / 200\n/finances/ / 200\n");
  assert.ok(!redirections(routes(app)).includes("index.html"));
});

test("préparer : _redirects, _headers et un 404.html identique à index.html (un fichier de données absent répond 404)", () => {
  const dist = mkdtempSync(join(tmpdir(), "cf-"));
  writeFileSync(join(dist, "index.html"), "<!doctype html><title>Repère</title>");
  const liste = preparer(app, dist);
  assert.equal(readFileSync(join(dist, "404.html"), "utf8"), readFileSync(join(dist, "index.html"), "utf8"));
  assert.equal(readFileSync(join(dist, "_redirects"), "utf8").trim().split("\n").length, liste.length * 2);
  assert.match(readFileSync(join(dist, "_headers"), "utf8"), /\/sw\.js\n {2}Cache-Control: no-cache/);
  assert.ok(existsSync(join(dist, "_headers")));
});

test("sécurité : CSP stricte (aucun unsafe pour les scripts, empreinte du script écrit), cadres interdits, aucun référent", async () => {
  const { entetes, empreintesScripts } = await import("../scripts/cloudflare.mjs");
  const html = "<head><script>console.log(1)</script><script src=\"/a.js\" defer></script></head>";
  assert.equal(empreintesScripts(html).length, 1, "seul le script écrit dans la page a une empreinte");
  const t = entetes(html);
  const csp = /Content-Security-Policy: (.*)/.exec(t)[1];
  const script = /script-src ([^;]*)/.exec(csp)[1];
  assert.ok(!/unsafe/.test(script), "script-src sans unsafe-inline ni unsafe-eval : " + script);
  assert.match(script, /'sha256-[A-Za-z0-9+/=]+'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /connect-src 'self'(;|$)/, "les données viennent du même hôte, rien d'autre (invariant 2)");
  assert.match(t, /X-Frame-Options: DENY/);
  /* 29/12/2026 : HSTS sur toutes les réponses (mesuré absent en production) ; jamais preload, le domaine n'est pas à Repère. */
  assert.match(t, /Strict-Transport-Security: max-age=31536000\n/); assert.doesNotMatch(t, /preload|includeSubDomains/);
  assert.match(t, /Referrer-Policy: no-referrer/);
  assert.match(t, /^\/\*$/m, "les en-têtes de sécurité valent pour toutes les adresses");
});

/* 01/12/2026 (mega-patch securite, lot D) : isolation d'origine, et LA MEME politique pour Netlify (ancien site et
   donnees lues par le telephone), qui n'avait aucun en-tete de securite dans le depot. */
test("sécurité : isolation d'origine (COOP, CORP) sur Cloudflare", async () => {
  const { entetes } = await import("../scripts/cloudflare.mjs");
  const t = entetes("<html><head></head></html>");
  assert.match(t, /Cross-Origin-Opener-Policy: same-origin/);
  assert.match(t, /Cross-Origin-Resource-Policy: same-origin/);
});

test("Netlify : _headers écrit au build du site, même bloc de sécurité que Cloudflare, sans CORS ouvert", async () => {
  const { entetesSecurite } = await import("../scripts/cloudflare.mjs");
  const { ecrireEntetesNetlify } = await import("../../../scripts/entetes-netlify.mjs");
  const d = mkdtempSync(join(tmpdir(), "netlify-"));
  writeFileSync(join(d, "index.html"), '<html><head><script type="module" src="/assets/a.js"></script><script>console.log(1)</script></head></html>');
  ecrireEntetesNetlify(d);
  const t = readFileSync(join(d, "_headers"), "utf8");
  assert.ok(t.includes(entetesSecurite(readFileSync(join(d, "index.html"), "utf8")).join("\n")), "le bloc de sécurité est celui de Cloudflare");
  assert.match(t, /frame-ancestors 'none'/); assert.match(t, /X-Frame-Options: DENY/); assert.match(t, /'sha256-/);
  assert.doesNotMatch(t, /Access-Control-Allow-Origin/);
  assert.match(t, /\/sw\.js\n  Cache-Control: no-cache/);
});

test("Netlify : le build du site appelle bien entetes-netlify.mjs (sinon _headers ne part jamais)", () => {
  const web = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "web", "package.json"), "utf8"));
  assert.match(web.scripts.build, /entetes-netlify\.mjs dist$/);
});

test("image de partage (09/12/2026) : lisible par les autres sites, le reste du site garde CORP same-origin", async () => {
  const { entetes } = await import("../scripts/cloudflare.mjs");
  const t = entetes("<html><head></head></html>");
  const blocs = t.split(/\n(?=\/)/);
  const image = blocs.find(b => b.startsWith("/og-image.jpg\n"));
  assert.ok(image, "un bloc pour /og-image.jpg");
  assert.match(image, /^  ! Cross-Origin-Resource-Policy$/m, "CORP retiré pour l'image (syntaxe « ! » de Cloudflare)");
  assert.match(blocs.find(b => b.startsWith("/*\n")), /Cross-Origin-Resource-Policy: same-origin/, "le reste du site inchangé");
});
