import { createRequire } from "node:module";
let pw; try { pw = createRequire(process.cwd() + "/")("playwright"); } catch { pw = createRequire(process.cwd() + "/mono/")("playwright"); }
const B = "https://repere-enq.pages.dev";
const nav = await pw.chromium.launch();
const c = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: "Europe/Paris", serviceWorkers: "block" });
await c.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
for (const u of ["/scrutins","/scrutins?chambre=senat","/scrutins?mode=qag","/scrutins?mode=qe","/elu?nom=Arnaud%20Saint-Martin&role=D%C3%A9put%C3%A9&echelon=france&niveau=Parlement&institution=Assembl%C3%A9e%20nationale","/senateur?m=21071F","/senat-travaux","/semaine","/deliberations","/groupe?g=EPR","/chez-vous","/finances","/qui-decide","/a-venir","/","/donnees-etat","/recherche?q=budget","/demarches","/pour-vous","/explorer","/sources"]) {
  const p = await c.newPage(); await p.goto(B + u, { waitUntil: "networkidle" }).catch(() => {}); await p.waitForTimeout(3000);
  const r = await p.evaluate(() => { const s = [...document.querySelectorAll("*")].filter(e => e.clientHeight > 400 && getComputedStyle(e).overflowY !== "visible").sort((a, b) => b.scrollHeight - a.scrollHeight)[0]; if (!s) return ["?"];
    let n = s; const H = s.scrollHeight; for (let k = 0; k < 12; k++) { const g = [...n.children].filter(e => e.getBoundingClientRect().height > H * 0.8); if (g.length === 1) n = g[0]; else break; }
    return [H, ...[...n.children].filter(e => e.getBoundingClientRect().height > 60).map(e => Math.round(e.getBoundingClientRect().height) + " " + (e.innerText || "").replace(/\s+/g, " ").slice(0, 46))]; });
  console.log("S1 " + decodeURIComponent(u).slice(0, 40) + " = " + r.slice(0, 16).join(" | ")); await p.close();
}
await nav.close();
