/* LIENS SORTANTS (01/12/2026, mega-patch securite, lot C ; audit P1-1).
 * Une quarantaine de liens ouverts par l'application viennent des DONNEES (source officielle, site de mairie, RSS,
 * candidats). Sans controle de schema, un fichier altere pouvait faire ouvrir `javascript:` (bloque par la CSP sur le
 * web, pas ailleurs), `intent:` ou un schema d'application sur le telephone. Regle : https: et mailto: seulement,
 * par UNE fonction (src/lib/lien-sur.js), et aucun appel direct a Linking.openURL / window.open ailleurs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { lienSur, mentionPdf } from "../src/lib/lien-sur.js";

const MOBILE = new URL("..", import.meta.url).pathname;

test("lienSur : https et mailto passent, tout le reste est refuse", () => {
  for (const ok of ["https://www.assemblee-nationale.fr/dyn/17/dossiers/x", "https://data.ofgl.fr/explore?q=77284#a", "mailto:repere0@protonmail.com?subject=Bug%20Rep%C3%A8re"])
    assert.equal(lienSur(ok), ok, ok);
  for (const ko of ["javascript:alert(1)", " JaVaScRiPt:alert(1)", "java\tscript:alert(1)", "data:text/html,<script>", "vbscript:x", "intent://x#Intent;end",
                    "file:///etc/passwd", "http://exemple.fr", "repere://elu", "tel:0102030405", "sms:0102", "//exemple.fr", "/finances", "", null, undefined, 42,
                    "https://", "https://user:mdp@exemple.fr/", "mailto:", "https://exemple.fr/\u0000"])
    assert.equal(lienSur(ko), null, String(ko));
});

test("aucun Linking.openURL, window.open ni window.location.href = hors de src/lib/ouvrir-lien.ts", () => {
  const fautes = [];
  const parcourir = d => {
    for (const n of fs.readdirSync(d)) {
      const f = path.join(d, n);
      if (fs.statSync(f).isDirectory()) { parcourir(f); continue; }
      if (!/\.(tsx?|jsx?)$/.test(n) || f.endsWith(path.join("lib", "ouvrir-lien.ts"))) continue;
      let dansCommentaire = false;
      fs.readFileSync(f, "utf8").split("\n").forEach((l, i) => {
        let code = "";
        for (let k = 0; k < l.length; k++) {
          if (dansCommentaire) { if (l.startsWith("*/", k)) { dansCommentaire = false; k++; } continue; }
          if (l.startsWith("/*", k)) { dansCommentaire = true; k++; continue; }
          if (l.startsWith("//", k)) break;
          code += l[k];
        }
        if (/Linking\.openURL\s*\(|window\.open\s*\(|window\.location\.href\s*=[^=]/.test(code)) fautes.push(`${path.relative(MOBILE, f)}:${i + 1}`);
      });
    }
  };
  parcourir(path.join(MOBILE, "src"));
  assert.deepEqual(fautes, []);
});

/* 28/12/2026 : l'ancien site et les pages écrites au build ouvrent aussi des onglets ; aucun ne laisse la main sur Repère. */
test("chaque target=\"_blank\" porte rel=\"noopener\" ou \"noreferrer\"", () => {
  const MONO = path.resolve(MOBILE, "../.."), fautes = [];
  let vus = 0;
  const parcourir = d => {
    if (!fs.existsSync(d)) return;
    for (const n of fs.readdirSync(d)) {
      if (["node_modules", "dist", "dist-web"].includes(n)) continue;
      const f = path.join(d, n);
      if (fs.statSync(f).isDirectory()) { parcourir(f); continue; }
      if (!/\.(tsx?|jsx?|mjs|html)$/.test(n)) continue;
      for (const [balise] of fs.readFileSync(f, "utf8").matchAll(/<a\b[^>]*target=\\?["']_blank[^>]*>/g)) {
        vus++;
        if (!/rel=\\?["'][^"']*(noopener|noreferrer)/.test(balise)) fautes.push(`${path.relative(MONO, f)} : ${balise.slice(0, 90)}`);
      }
    }
  };
  for (const d of ["apps/web/src", "apps/mobile/src", "apps/mobile/public", "apps/mobile/scripts", "packages/ui/src", "packages/core/src"]) parcourir(path.join(MONO, d));
  assert.ok(vus >= 5, `${vus} liens vus`);
  assert.deepEqual(fautes, []);
});

/* 28/12/2026 (porteur) : un PDF se dit avant de s'ouvrir, à l'écran et au lecteur d'écran. */
test("un lien vers un PDF le dit ; une page ne le dit pas", () => {
  assert.equal(mentionPdf("https://www.assemblee-nationale.fr/connaissance/reglement.pdf"), " (PDF)");
  assert.equal(mentionPdf("https://exemple.invalid/a.PDF?v=2#page=3"), " (PDF)");
  for (const u of ["https://exemple.invalid/pdf", "https://exemple.invalid/?f=a.pdf", "", null, "pas une adresse"]) assert.equal(mentionPdf(u), "");
});

/* Une donnée qui n'a pas pu être lue est une alerte (role="alert") ; une absence normale ne l'est pas. */
test("chaque message de panne est annoncé comme une alerte", () => {
  const fautes = [];
  let vus = 0;
  const parcourir = d => {
    for (const n of fs.readdirSync(d)) {
      const f = path.join(d, n);
      if (fs.statSync(f).isDirectory()) { parcourir(f); continue; }
      if (!n.endsWith(".tsx")) continue;
      for (const l of fs.readFileSync(f, "utf8").split("\n")) {
        if (!/<Vide /.test(l) || !/Réessayer|encore sur cet appareil|indisponible|pas arrivé|pas pu|pas disponible|PAS_ARRIVE/.test(l)) continue;
        vus++;
        if (!/<Vide [^>]*\bpanne\b/.test(l)) fautes.push(`${path.relative(MOBILE, f)} : ${l.trim().slice(0, 100)}`);
      }
    }
  };
  parcourir(path.join(MOBILE, "src"));
  assert.ok(vus >= 20, `${vus} messages vus`);
  assert.deepEqual(fautes, []);
});
