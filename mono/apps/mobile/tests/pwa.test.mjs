// Garde PWA : manifeste standalone, balises iOS, rewrite Vercel qui ne masque pas les donnees.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { construireManifeste, injecterBalises, manques } from "../scripts/pwa.mjs";

const app = JSON.parse(readFileSync(new URL("../app.json", import.meta.url), "utf8"));
const HTML = '<html><head><meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" /></head><body></body></html>';

test("le manifeste est standalone, avec icônes présentes sur disque", () => {
  const m = construireManifeste(app);
  assert.equal(m.display, "standalone");
  assert.equal(m.start_url, "/");
  for (const i of m.icons) assert.ok(existsSync(new URL("../public" + i.src, import.meta.url)), i.src);
  assert.ok(existsSync(new URL("../public/apple-touch-icon.png", import.meta.url)));
});

test("installation Android : identité stable et icône masquable dont le logo tient dans la zone sûre", () => {
  const m = construireManifeste(app);
  assert.equal(m.id, "/");
  assert.ok(m.theme_color && m.background_color, "couleurs de thème et de fond");
  const masq = m.icons.find(i => i.purpose === "maskable");
  assert.ok(masq && masq.sizes === "512x512", "une icône 512 masquable");
  assert.ok(m.icons.some(i => i.purpose === "any" && i.sizes === "192x192"), "une icône 192 ordinaire");
});

test("les balises iOS et viewport-fit=cover sont injectées, une seule fois", () => {
  const h = injecterBalises(HTML, app);
  assert.deepEqual(manques(h, construireManifeste(app)), []);
  assert.equal(injecterBalises(h, app), h);
});

test("partage d'un lien et langue : Open Graph communs, html lang=fr, statut iOS translucide, mode autonome", () => {
  const h = injecterBalises(HTML.replace(/<html[^>]*>/, "<html>"), app);
  for (const p of ["og:type", "og:site_name", "og:title", "og:description", "og:locale"]) assert.ok(h.includes(`property="${p}"`), p);
  assert.match(h, /<html lang="fr"/);
  assert.match(h, /apple-mobile-web-app-status-bar-style" content="black-translucent"/);
  assert.equal(construireManifeste(app).display, "standalone");
  assert.equal(injecterBalises(h, app), h, "idempotent");
});

test("aperçu de lien (23/11/2026, audit C6) : og:url et og:image absolus, grande carte, theme-color unique", () => {
  const h = injecterBalises(HTML, app);
  const adresse = app.expo.extra.adressePublique.replace(/\/$/, "");
  assert.match(adresse, /^https:\/\//, "adresse publique en https dans app.json");
  assert.ok(h.includes(`<meta property="og:url" content="${adresse}/" />`), "og:url");
  assert.ok(h.includes(`<meta property="og:image" content="${adresse}/og-image.jpg" />`), "og:image absolue");
  assert.ok(h.includes('<meta name="twitter:card" content="summary_large_image" />'), "grande carte");
  assert.ok(existsSync(new URL("../public/og-image.jpg", import.meta.url)), "public/og-image.jpg existe");
  const avecTheme = injecterBalises(HTML.replace("</head>", '<meta name="theme-color" content="#09090B">\n</head>'), app);
  assert.equal((avecTheme.match(/name="theme-color"/g) || []).length, 1, "theme-color écrit une seule fois");
  const sansAdresse = { ...app, expo: { ...app.expo, extra: {} } };
  assert.ok(!injecterBalises(HTML, sansAdresse).includes("og:image"), "sans adresse : pas d'image introuvable");
});

test("partage sur X et LinkedIn (porteur, 09/12/2026) : titre, description et image JPEG, balises twitter explicites", () => {
  const h = injecterBalises(HTML, app);
  const adresse = app.expo.extra.adressePublique.replace(/\/$/, "");
  const TITRE = "Repère - La vie publique, près de chez vous.";
  const DESCRIPTION = "Comprenez les décisions publiques, les budgets et les votes près de chez vous. Application civique neutre, open source et sans tracking. (Bêta)";
  assert.match(h, new RegExp(`<title>${TITRE.replace(/[.()]/g, "\\$&")}</title>`), "<title>");
  for (const [cle, val] of [["og:title", TITRE], ["og:description", DESCRIPTION], ["og:image", `${adresse}/og-image.jpg`], ["og:type", "website"]])
    assert.ok(h.includes(`<meta property="${cle}" content="${val}" />`), cle);
  for (const [cle, val] of [["twitter:card", "summary_large_image"], ["twitter:title", TITRE], ["twitter:description", DESCRIPTION], ["twitter:image", `${adresse}/og-image.jpg`]])
    assert.ok(h.includes(`<meta name="${cle}" content="${val}" />`), cle);
  assert.ok(h.includes('<meta property="og:image:type" content="image/jpeg" />'), "og:image:type");
  assert.equal((h.match(/<title>/g) || []).length, 1, "un seul <title>");
  const jpg = readFileSync(new URL("../public/og-image.jpg", import.meta.url));
  assert.equal(jpg[0], 0xff); assert.equal(jpg[1], 0xd8, "public/og-image.jpg est un JPEG");
  assert.equal(jpg.readUInt16BE(jpg.indexOf(Buffer.from([0xff, 0xc0])) + 5), 630, "630 px de haut");
  assert.equal(jpg.readUInt16BE(jpg.indexOf(Buffer.from([0xff, 0xc0])) + 7), 1200, "1200 px de large");
});

test("la garde voit une balise manquante", () => {
  assert.ok(manques(HTML, construireManifeste(app)).length > 0);
  assert.ok(manques(HTML.replace("</head>", "</head>"), { display: "browser", icons: [] }).includes("display standalone"));
});

test("vercel.json : tout va vers index.html sauf data/, _expo/, assets/ et les fichiers à la racine", () => {
  const v = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const r = v.rewrites[0];
  assert.equal(r.destination, "/index.html");
  const re = new RegExp("^" + r.source + "$");
  for (const ok of ["/elu", "/scrutins/12", "/recherche"]) assert.ok(re.test(ok), ok);
  for (const non of ["/data/communes.json", "/_expo/static/js/web/x.js", "/assets/a.png",
    // 12/11/2026 : sur Vercel le rewrite masquait ces fichiers (« Unmatched Route » sur /apple-touch-icon.png) : iOS ne trouvait pas l'icône.
    "/apple-touch-icon.png", "/icon-192.png", "/icon-512.png", "/manifest.json", "/sw.js", "/favicon.ico"]) assert.ok(!re.test(non), non);
});

test("le service worker : liste et version écrites, /data/ jamais intercepté", async () => {
  const { preparerSw } = await import("../scripts/pwa.mjs");
  const src = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
  const a = preparerSw(src, ["/", "/index.html", "/_expo/a.js"]);
  assert.ok(!a.includes("__VERSION__") && a.includes('"/_expo/a.js"'));
  assert.notEqual(a, preparerSw(src, ["/", "/index.html", "/_expo/b.js"]), "la version doit suivre la liste");
  assert.ok(/pathname\.startsWith\("\/data\/"\)/.test(src), "les données doivent passer sans cache (invariants 2 et 9)");
  assert.throws(() => preparerSw("const VERSION = 1;", []));
});

test("la garde voit l'enregistrement du service worker manquant", () => {
  const h = injecterBalises(HTML, app);
  assert.ok(h.includes("serviceWorker.register('/sw.js')"));
  assert.ok(manques(h.replace("serviceWorker.register('/sw.js')", ""), construireManifeste(app)).length > 0);
});

test("vercel.json : sw.js jamais gardé par le CDN", () => {
  const v = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const h = v.headers.find(x => x.source === "/sw.js");
  assert.match(h.headers[0].value, /no-cache/);
});

test("node_modules : dossier renommé et adresses réécrites (Vercel ne l'envoie jamais)", async () => {
  const { deplacerNodeModules, restesNodeModules } = await import("../scripts/pwa.mjs");
  const { mkdtempSync, mkdirSync, writeFileSync, readFileSync: lire, existsSync: existe } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const d = mkdtempSync(join(tmpdir(), "pwa-"));
  mkdirSync(join(d, "assets/node_modules/@expo-google-fonts/manrope"), { recursive: true });
  mkdirSync(join(d, "_expo/static/js/web"), { recursive: true });
  writeFileSync(join(d, "assets/node_modules/@expo-google-fonts/manrope/m.ttf"), "x");
  writeFileSync(join(d, "_expo/static/js/web/e.js"), 'm.exports={uri:"/assets/node_modules/@expo-google-fonts/manrope/m.ttf"}');
  assert.ok(restesNodeModules(d).length > 0, "la garde doit voir node_modules");
  deplacerNodeModules(d);
  assert.ok(existe(join(d, "assets/vendor/@expo-google-fonts/manrope/m.ttf")));
  assert.ok(lire(join(d, "_expo/static/js/web/e.js"), "utf8").includes('"/assets/vendor/@expo-google-fonts/manrope/m.ttf"'));
  assert.deepEqual(restesNodeModules(d), []);
});

test("Vercel relié à Git : les réglages de build vivent dans vercel.json, app.json dit metro + single", () => {
  const v = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  assert.equal(v.buildCommand, "npm run build:web");
  assert.equal(v.outputDirectory, "dist");
  assert.equal(v.installCommand, "npm ci --no-audit --no-fund", "apps/mobile est hors de l espace pnpm : npm ci sur son verrou");
  assert.ok(!/pnpm/.test(v.installCommand + v.buildCommand), "aucun pnpm : mobile a sa propre installation");
  assert.equal(app.expo.web.bundler, "metro");
  assert.equal(app.expo.web.output, "single");
});

test("les icônes d'installation sont carrées (en-tête PNG) : iOS ne les recadre pas", () => {
  for (const [f, n] of [["apple-touch-icon.png", 180], ["icon-192.png", 192], ["icon-512.png", 512]]) {
    const b = readFileSync(new URL("../public/" + f, import.meta.url));
    assert.equal(b.readUInt32BE(16), n, f + " largeur"); assert.equal(b.readUInt32BE(20), n, f + " hauteur");
  }
});

test("la balise apple-touch-icon est explicite : 180x180, version dans l'adresse, fichier carré de 180 px", () => {
  const h = injecterBalises(HTML, app);
  const m = h.match(/<link rel="apple-touch-icon" sizes="180x180" href="(\/apple-touch-icon\.png)\?v=\d+" \/>/);
  assert.ok(m, "balise absente ou sans sizes/version");
  assert.ok(existsSync(new URL("../public" + m[1], import.meta.url)));
});

test("sans JavaScript, le message est en français (audit V1, 27/11/2026)", async () => {
  const { injecterBalises, manques } = await import("../scripts/pwa.mjs");
  const app = JSON.parse(readFileSync(new URL("../app.json", import.meta.url), "utf8"));
  const html = '<html><head><meta name="viewport" content="width=device-width"></head><body><noscript>\n      You need to enable JavaScript to run this app.\n    </noscript><div id="root"></div></body></html>';
  const sortie = injecterBalises(html, app);
  assert.match(sortie, /<noscript>Repère a besoin de JavaScript/);
  assert.doesNotMatch(sortie, /You need to enable/);
  assert.ok(manques(html, { display: "standalone", icons: [1] }).includes("message sans JavaScript en anglais"));
});

/* 03/12/2026 (porteur, iPhone, application installée) : une bande BLANCHE en bas de l'écran, en mode sombre. html et body
   n'avaient aucun fond : sous l'application (zone de la barre d'accueil), le blanc par défaut du navigateur se voyait.
   Le HTML pose le fond de l'application dès le premier affichage ; l'application le suit ensuite (thème clair ou sombre). */
test("fond de la page : html et body prennent le fond de l'application, jamais le blanc par défaut", () => {
  const h = injecterBalises(HTML, app);
  const style = (h.match(/<style id="repere-ios">([^<]*)<\/style>/) || [])[1] || "";
  assert.match(style, new RegExp(`html,body\\{[^}]*background-color:${app.expo.web.backgroundColor}`), "fond sombre posé dans le HTML");
  const layout = readFileSync(new URL("../src/app/_layout.tsx", import.meta.url), "utf8");
  assert.match(layout, /document\.documentElement\.style\.backgroundColor = couleurs\.sol/, "le fond suit le thème choisi");
  assert.match(layout, /document\.body\.style\.backgroundColor = couleurs\.sol/, "body aussi");
});
