#!/usr/bin/env node
/* ESSAI DES EN-TÊTES ET DES REDIRECTIONS EN PRODUCTION (crunch du 29/12/2026, S1 et S4). Le conteneur de développement ne
 * joint pas la production ; le runner, si. Lecture seule : quelques requêtes GET, rien n'est publié.
 *   node mono/scripts/essai-entetes.mjs
 * Pour chaque réponse (HTML, JSON, 404, redirection), la présence des en-têtes de sécurité ; pour les anciennes adresses
 * de repereapp.netlify.app, la destination de la redirection, y compris avec un paramètre d'URL libre (next=, redirect=,
 * url=) : la destination doit rester sur le site de Repère. */
const PROD = process.env.REPERE_PROD || "https://repere-enq.pages.dev";
const ANCIEN = process.env.REPERE_ANCIEN || "https://repereapp.netlify.app";
const ATTENDUS = ["content-security-policy", "x-content-type-options", "referrer-policy", "permissions-policy", "x-frame-options", "strict-transport-security"];
const PIEGE = "https://exemple-malveillant.test/";
let manques = 0, ouverts = 0;
const lire = async url => { const r = await fetch(url, { redirect: "manual" }); return r; };
const ligne = (nom, url, r) => {
  const presents = ATTENDUS.filter(h => r.headers.get(h));
  const absents = ATTENDUS.filter(h => !r.headers.get(h));
  console.log(`${nom.padEnd(28)} ${String(r.status).padEnd(4)} ${url}`);
  console.log(`   présents : ${presents.join(", ") || "aucun"}`);
  if (absents.length) console.log(`   ABSENTS  : ${absents.join(", ")}`);
  const csp = r.headers.get("content-security-policy");
  if (csp) console.log(`   CSP frame-ancestors : ${/frame-ancestors 'none'/.test(csp) ? "oui" : "NON"}`);
  const loc = r.headers.get("location"); if (loc) console.log(`   → ${loc}`);
  return absents;
};
console.log("== Production (Cloudflare Pages) ==");
for (const [nom, chemin] of [["HTML (accueil)", "/"], ["HTML (écran)", "/finances"], ["JSON", "/data/index.json"], ["404 (adresse inconnue)", "/cette-page-n-existe-pas"], ["404 (donnée absente)", "/data/absent-xyz.json"], ["Redirection (.html)", "/index.html"]]) {
  const r = await lire(PROD + chemin);
  const absents = ligne(nom, chemin, r);
  /* Le cœur : CSP, nosniff, referrer, permissions, cadres. HSTS est noté à part (domaine .dev préchargé). */
  manques += absents.filter(h => h !== "strict-transport-security").length;
}
console.log("\n== Ancien site (Netlify) : redirections ==");
for (const chemin of ["/", "/finances", "/index.html", "/qui-decide", "/scrutins", "/a-venir", "/elus", "/sources", "/dictionnaire", "/quiz",
  `/?next=${encodeURIComponent(PIEGE)}`, `/?redirect=${encodeURIComponent(PIEGE)}`, `/?url=${encodeURIComponent(PIEGE)}`, "//exemple-malveillant.test/", "/%2F%2Fexemple-malveillant.test/"]) {
  const r = await lire(ANCIEN + chemin);
  const loc = r.headers.get("location");
  let hote = null; try { hote = loc ? new URL(loc, ANCIEN).host : null; } catch { hote = "illisible"; }
  const ok = !loc || hote === new URL(PROD).host || hote === new URL(ANCIEN).host;
  if (!ok) ouverts++;
  console.log(`${String(r.status).padEnd(4)} ${chemin.padEnd(48)} → ${loc || "(aucune)"} ${ok ? "" : " REDIRECTION OUVERTE"}`);
}
console.log(`\nbilan : ${manques} en-tête(s) de sécurité manquant(s) (hors HSTS), ${ouverts} redirection(s) ouverte(s)`);
if (ouverts) process.exit(1);
