import { createRequire } from "node:module";
let pw; try { pw = createRequire(process.cwd() + "/")("playwright"); } catch { pw = createRequire(process.cwd() + "/mono/")("playwright"); }
const nav = await pw.chromium.launch(); const B = "https://repere-enq.pages.dev";
for (const l of [390, 1440]) {
  const x = await nav.newContext({ viewport: { width: l, height: 900 } }); const p = await x.newPage(); let e = 0; p.on("pageerror", () => e++);
  await p.goto(B + "/recherche", { waitUntil: "networkidle" }); await p.waitForTimeout(2000);
  for (const q of ["Lyon", "Rouen", "melum", "Melun"]) { await p.locator("input").last().fill(q); await p.waitForTimeout(2500); const t = (await p.locator("body").innerText()).replace(/\s+/g, " ");
    console.log(`S1 ${l} ${q} aucun ${/Aucun résultat pour|Aucune commune trouvée/.test(t)} suggestion ${/Vouliez-vous dire/.test(t)} couverture ${/couvre l'Île-de-France en bêta/.test(t)} erreurs ${e}`); }
  await x.close();
}
/* États interactifs : survol, appui, focus clavier, nom accessible. Lecture seule : on relâche hors de l'élément. */
const R = ["/", "/chez-vous", "/qui-decide", "/finances?detail=1", "/a-venir", "/demarches", "/parlement", "/scrutins", "/deputes", "/senateurs", "/dictionnaire", "/quiz", "/recherche", "/reglages", "/elections", "/sources", "/faq", "/manifeste", "/candidats"];
const lireStyle = h => { const f = n => { const s = getComputedStyle(n); return [s.backgroundColor, s.opacity, s.color, s.borderColor, s.transform, s.textDecorationLine, s.boxShadow].join("|"); }; return [h, ...h.querySelectorAll("*")].slice(0, 25).map(f).join("#"); };
for (const r of R) {
  const x = await nav.newContext({ viewport: { width: 1440, height: 900 } });
  await x.addInitScript(() => { localStorage.setItem("repere.departement", JSON.stringify({ d: "77", v: "77288", c: "77288" })); localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, animationsReduites: true })); });
  const p = await x.newPage(); let e = 0; p.on("pageerror", () => e++);
  await p.goto(B + r, { waitUntil: "networkidle" }).catch(() => {}); await p.waitForTimeout(1800);
  const els = await p.$$("a,button,[role=button],[role=link],[role=tab],[role=switch],[role=radio]"); let n = 0, muetSurvol = [], muetAppui = [], sansNom = 0;
  for (const h of els) { if (n >= 45) break; const b = await h.boundingBox(); if (!b || b.width < 4 || b.y < 0 || b.y + b.height > 900) continue;
    const inactif = await h.evaluate(z => z.getAttribute("aria-disabled") === "true" || z.disabled); if (inactif) continue; n++;
    const nom = await h.evaluate(z => (z.getAttribute("aria-label") || z.innerText || "").trim().slice(0, 28)); if (!nom) sansNom++;
    await p.mouse.move(1, 899); await p.waitForTimeout(60); const s0 = await h.evaluate(lireStyle);
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(110); const s1 = await h.evaluate(lireStyle);
    await p.mouse.down(); await p.waitForTimeout(110); const s2 = await h.evaluate(lireStyle).catch(() => s1); await p.mouse.move(1, 899); await p.mouse.up();
    if (s0 === s1) muetSurvol.push(nom); if (s2 === s0) muetAppui.push(nom); }
  const sansFocus = []; let tabs = 0; await p.mouse.move(1, 899);
  for (let i = 0; i < 25; i++) { await p.keyboard.press("Tab"); const f = await p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return null; const s = getComputedStyle(a); return { ok: (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 1) || s.boxShadow !== "none", nom: (a.getAttribute("aria-label") || a.innerText || a.tagName).trim().slice(0, 28) }; }); if (!f) break; tabs++; if (!f.ok) sansFocus.push(f.nom); }
  console.log(`S2 ${r} vus ${n} sansNom ${sansNom} | survol muet ${muetSurvol.length} [${[...new Set(muetSurvol)].slice(0, 6).join(" ; ")}] | appui muet ${muetAppui.length} [${[...new Set(muetAppui)].slice(0, 6).join(" ; ")}] | focus ${tabs} sans ${sansFocus.length} [${[...new Set(sansFocus)].slice(0, 5).join(" ; ")}] | erreurs ${e}`.replace(/\n/g, " "));
  await x.close();
}
await nav.close();
