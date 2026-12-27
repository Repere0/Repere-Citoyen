import { createRequire } from "node:module";
let pw; try { pw = createRequire(process.cwd() + "/")("playwright"); } catch { pw = createRequire(process.cwd() + "/mono/")("playwright"); }
const B = "https://repere-enq.pages.dev", dis = (...a) => console.log("S1 " + a.join(" | "));
const nav = await pw.chromium.launch();
for (const [ch, com, mode] of [["/","77288","sombre"],["/","75056","sombre"],["/","94076","sombre"],["/","95527","clair"],["/","77014","sombre"],["/chez-vous","77288","sombre"],["/chez-vous","94076","sombre"],["/deliberations","94076","sombre"],["/a-venir","77288","sombre"],["/presidentielle-2027",null,"sombre"],["/finances","77288","sombre"],["/qui-decide","77288","sombre"],["/senat-travaux",null,"sombre"],["/","95527","sombre"],["/elu?nom=Arnaud%20Saint-Martin&role=D%C3%A9put%C3%A9&echelon=france&niveau=Parlement&institution=Assembl%C3%A9e%20nationale","77288","sombre"],["/chez-vous","95527","sombre"],["/finances","95527","sombre"],["/senat-travaux?cat=enquetes",null,"sombre"],["/manifeste",null,"sombre"],["/charte-de-refus",null,"clair"],["/neutralite-2027",null,"sombre"],["/candidats",null,"sombre"],["/scrutins",null,"sombre"]]) {
  const c = await nav.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: "Europe/Paris" });
  await c.addInitScript(([com, mode]) => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode, animationsReduites: true, alertes: [] })); if (com) localStorage.setItem("repere.departement", JSON.stringify({ d: com.slice(0,2), c: com })); }, [com, mode]);
  const p = await c.newPage(), err = []; p.on("pageerror", e => err.push(e.message.slice(0, 80)));
  await p.goto(B + ch, { waitUntil: "networkidle" }).catch(() => {}); await p.waitForTimeout(4000);
  const r = await p.evaluate(() => { const g = id => { const e = document.querySelector(`[data-testid="${id}"]`); return e ? (e.innerText || "").replace(/\s+/g, " ").slice(0, 260) + " @" + Math.round(e.getBoundingClientRect().y) : null; };
    const h = Math.max(...[...document.querySelectorAll("*")].filter(e => e.clientHeight > 400 && e.scrollHeight > e.clientHeight).map(e => e.scrollHeight), 0);
    return { h, ...Object.fromEntries(["selecteur-commune","synthese-commune","comparaison-commune","phrase-deliberations","deliberation","phrase-calendrier","prochaine-date","carte-travail","tete-elu","voir-aussi","comparaison-strate","quiz-de-page","phrase-hero","bandeau-semaine","niveau-replie"].map(k => [k, g(k)]).filter(x => x[1])) }; });
  dis(ch, com, JSON.stringify(r), "erreurs " + err.length, err[0] || ""); await c.close();
}
await nav.close();
