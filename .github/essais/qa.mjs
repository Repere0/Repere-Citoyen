import { createRequire } from "node:module";
let pw; try { pw = createRequire(process.cwd() + "/")("playwright"); } catch { pw = createRequire(process.cwd() + "/mono/")("playwright"); }
const B = "https://repere-enq.pages.dev"; let n = 0, vus = 0;
const coupes = () => {
  const plat = t => (t || "").replace(/\s+/g, " ").trim();
  const story = document.querySelector('[data-testid="carte-story"]');
  const out = [];
  for (const e of document.querySelectorAll("div, span")) {
    if (!e.offsetParent || (story && story.parentElement && story.parentElement.contains(e))) continue;
    const st = getComputedStyle(e);
    const limite = (st.webkitLineClamp && st.webkitLineClamp !== "none") || st.textOverflow === "ellipsis";
    if (!limite) continue;
    const t = plat(e.textContent);
    if (t.length < 4) continue;
    const coupe = e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2;
    if (!coupe) continue;
    /* 1. « Lire tout » dans le même bloc (le parent du lien ou du titre). */
    let bloc = e; for (let k = 0; k < 4 && bloc.parentElement; k++) bloc = bloc.parentElement;
    if (/Lire tout|Lire la suite|Réduire/.test(bloc.textContent || "")) continue;
    out.push(t.slice(0, 70));
  }
  return [...new Set(out)];
};


const nav = await pw.chromium.launch();
const P = ["/","/chez-vous","/qui-decide","/finances","/a-venir","/outils","/elus","/scrutins","/scrutins?chambre=senat","/scrutins?mode=qag","/scrutins?mode=qe","/vote","/semaine","/deliberations","/presidentielle-2027","/senat-travaux","/senat-travaux?cat=enquetes","/recherche?q=budget","/elections","/repere-du-jour","/charte-de-refus","/groupe?g=EPR",
"/elu?nom=Arnaud%20Saint-Martin&role=D%C3%A9put%C3%A9&echelon=france&niveau=Parlement&institution=Assembl%C3%A9e%20nationale","SENATEUR"];
for (const [l, com] of [[390,"94076"],[1024,"94076"],[1440,"94076"],[390,"77288"],[1440,"75056"]]) {
  const c = await nav.newContext({ viewport: { width: l, height: 900 }, timezoneId: "Europe/Paris", serviceWorkers: "block", reducedMotion: "reduce" });
  await c.addInitScript(com => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: com.slice(0,2), c: com })); }, com);
  const p = await c.newPage(); const err = []; p.on("pageerror", e => err.push(e.message.slice(0, 80)));
  let sen = null;
  for (let e of P) {
    if (e === "SENATEUR") { if (!sen) { console.log("S1 " + l + " " + com + " : aucun lien de sénateur trouvé"); continue; } e = sen; }
    await p.goto(B + e, { waitUntil: "networkidle" }).catch(() => {}); await p.waitForTimeout(2500);
    sen = sen || await p.evaluate(() => { const a = [...document.querySelectorAll("a[href*='/elu?']")].find(a => /role=S%C3%A9nat/i.test(a.getAttribute("href"))); return a && a.getAttribute("href"); });
    const t = await p.evaluate(coupes), len = await p.evaluate(() => document.body.innerText.length); vus++; n += t.length;
    if (t.length || len < 300 || e === sen) console.log(`S1 ${l} ${com} ${decodeURIComponent(e).slice(0,70)} (${len} car.) coupés ${t.length} : ${t.slice(0,6).join(" / ")}`);
  }
  if (err.length) console.log("S1 erreurs " + l + " " + com + " " + err.length + " " + err[0]);
  await c.close();
}
await nav.close(); console.log(`S1 TOTAL ${vus} pages, ${n} textes coupés`);
