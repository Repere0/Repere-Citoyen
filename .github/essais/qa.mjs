import { createRequire } from "node:module";
let pw; try { pw = createRequire(process.cwd() + "/")("playwright"); } catch { pw = createRequire(process.cwd() + "/mono/")("playwright"); }
const B = "https://repere-enq.pages.dev";
const d = await (await fetch(B + "/data/deputes.json")).json(), f = Object.values(d.deputes).map(x => x.fonction);
console.log("S1 deputes.json " + JSON.stringify(f.reduce((o, x) => ({ ...o, [x]: (o[x] || 0) + 1 }), {})));
const brut = await (await fetch(B + "/data/elus-regions/11.json")).text(); const r = JSON.parse(brut);
console.log("S1 region 11 : " + (r.elus || r).slice(0, 4).map(e => e.nom + ", " + e.fonction).join(" | ") + " | sexe publié : " + /"sexe"/.test(brut));
const nav = await pw.chromium.launch();
for (const [l, com] of [[390, "77288"], [1440, "77288"], [390, "94076"], [390, "78551"], [390, "75056"]]) {
  const c = await nav.newContext({ viewport: { width: l, height: 900 }, timezoneId: "Europe/Paris", serviceWorkers: "block", reducedMotion: "reduce" });
  await c.addInitScript(com => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair" })); localStorage.setItem("repere.departement", JSON.stringify({ d: com.slice(0, 2), c: com })); }, com);
  const p = await c.newPage(); let e = 0; p.on("pageerror", () => e++);
  for (const u of ["/chez-vous", "/qui-decide", "/vote"]) {
    await p.goto(B + u, { waitUntil: "networkidle" }).catch(() => {}); await p.waitForTimeout(2500);
    const t = await p.evaluate(() => [...document.querySelectorAll("[aria-label],h1,h2")].map(x => x.getAttribute("aria-label") || x.textContent).concat(document.body.innerText.split("\n")).filter(x => /D[ée]put[ée]|Pr[ée]siden(t|te)\b|Pr[ée]sident\(|Conseill[eè]re? |votre député/i.test(x)).map(x => x.trim().slice(0, 110)));
    console.log(`S1 ${l} ${com} ${u} [${await p.title()}] erreurs ${e} : ${[...new Set(t)].slice(0, 9).join(" / ")}`);
  }
  await c.close();
}
const c = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }); const p = await c.newPage();
for (const u of ["/scrutins?chambre=senat", "/reglages", "/recherche"]) { await p.goto(B + u, { waitUntil: "networkidle" }).catch(() => {}); await p.waitForTimeout(1500); console.log("S1 titre " + u + " = " + await p.title()); }
await nav.close();
