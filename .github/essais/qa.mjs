import { createRequire } from "node:module";
let pw; try { pw = createRequire(process.cwd() + "/")("playwright"); } catch { pw = createRequire(process.cwd() + "/mono/")("playwright"); }
const B = "https://repere-enq.pages.dev", nav = await pw.chromium.launch();
const j = await (await fetch(B + "/data/index.json")).json(); console.log("S1 elus " + JSON.stringify(j.sources?.elus).slice(0, 330)); console.log("S1 circo " + JSON.stringify(Object.entries(j.sources || {}).find(([k]) => /circo/.test(k))).slice(0, 400)); const m = await (await fetch(B + "/data/mairies-idf.json")).json(); console.log("S1 mairies " + JSON.stringify(m.source).slice(0, 330));
for (const l of [390, 1440]) { const p = await nav.newPage({ viewport: { width: l, height: 900 } }); await p.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true })));
  await p.goto(B + "/sources", { waitUntil: "networkidle" }); await p.waitForTimeout(3000); const h = await p.locator("body").innerText(); console.log(`S2 ${l} ${h.length} ODbL ${(h.match(/ODbL/g) || []).length} ` + h.replace(/\s+/g, " ").slice(60, 520));
  await p.goto(B + "/dictionnaire", { waitUntil: "networkidle" }); await p.waitForTimeout(1500); await p.getByRole("link", { name: /^Signaler une erreur/ }).locator("visible=true").last().click(); await p.waitForTimeout(800); console.log(`S3 ${l} ` + await p.locator('[data-testid="signaler-suite"]:visible').first().innerText().catch(() => "rien")); }
await nav.close();
