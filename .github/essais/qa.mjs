import { createRequire } from "node:module";
let pw; try { pw = createRequire(process.cwd() + "/")("playwright"); } catch { pw = createRequire(process.cwd() + "/mono/")("playwright"); }
const B = "https://repere-enq.pages.dev"; const nav = await pw.chromium.launch();
for (const com of ["77288","94076","95527","75056","77014"]) for (const u of ["/chez-vous","/qui-decide","/finances"]) {
  const c = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: "Europe/Paris", serviceWorkers: "block" });
  await c.addInitScript(com => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: com.slice(0,2), c: com })); }, com);
  const p = await c.newPage(); await p.goto(B + u, { waitUntil: "networkidle" }).catch(() => {}); await p.waitForTimeout(3000);
  const r = await p.evaluate(() => { const s = [...document.querySelectorAll('[role="main"]')].sort((a,b)=>b.scrollHeight-a.scrollHeight)[0]; const H = s.scrollHeight, o = [];
    const v = (n, k) => { for (const e of n.children) { const h = Math.round(e.getBoundingClientRect().height); if (h < 30) continue; if (h > 420 && k < 9 && e.children.length) v(e, k + 1); else o.push(h + " " + (e.innerText || "").replace(/\s+/g, " ").slice(0, 34)); } }; v(s, 0); return H + " | " + o.join(" | "); });
  console.log("S1 " + com + u + " = " + r.slice(0, 1000)); await c.close();
}
await nav.close();
