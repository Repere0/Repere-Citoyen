import { createRequire } from "node:module"; const { chromium } = createRequire(process.cwd() + "/")("playwright"); const B = "https://repere-enq.pages.dev";
const n = await chromium.launch(), c = await n.newContext({ viewport: { width: 390, height: 844 } }); await c.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenom: "T", prenomRepondu: true, animationsReduites: true })); localStorage.setItem("repere.departement", JSON.stringify({ d: "77", v: "77288" })); });
const p = await c.newPage(), er = []; p.on("pageerror", e => er.push(String(e).slice(0, 150)));
const lire = async (u, t = 5000) => { await p.goto(B + u, { waitUntil: "domcontentloaded" }); await p.waitForTimeout(t); return (await p.locator("body").innerText()).replace(/\s+/g, " "); };
let t = await lire("/actus"); console.log("S1 /actus mène à", p.url());
for (const u of ["/", "/chez-vous", "/pour-vous", "/tableau-de-bord", "/semaine"]) { t = await lire(u); console.log("S1", u, "mot Actualités :", /Actualités/.test(t), "| lien actus :", await p.locator('a[href*="actus"]').count(), "|", (t.match(/Dernière collecte réussie[^.]*\./) || [""])[0]); }
t = await lire("/charte-de-refus"); console.log("S1 charte", /10\.? ?un fil d'actualité/.test(t), /onzième point/i.test(t));
const e = await fetch(B + "/data/etat-donnees.json").then(r => r.json()); console.log("S1 données", JSON.stringify(e).slice(0, 160)); const a = await fetch(B + "/data/actus-hebdo.json"); console.log("S1 actus-hebdo", a.status, a.headers.get("content-type"));
console.log("S1 erreurs", er.length, er.join(" | ")); await n.close();
