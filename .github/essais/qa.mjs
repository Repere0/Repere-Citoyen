import { chromium } from "playwright"; import fs from "node:fs";
const B = "https://repere-enq.pages.dev"; const nav = await chromium.launch(); const J = async c => (await fetch(`${B}/data/${c}`)).json();
const l = Object.values((await J("deputes.json")).deputes).filter(d => d.acteurRef);
for (const d of [l[3], l[200], l[430]]) for (const voie of ["directe", "annuaire"]) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "Europe/Paris", serviceWorkers: "block" });
  await ctx.addInitScript(() => localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })));
  const p = await ctx.newPage(), t0 = Date.now(), req = {}, navs = [], attente = new Set(); p.on("request", r => { const u = r.url().replace(B, ""); req[u] = (req[u] || 0) + 1; attente.add(u); }); for (const e of ["requestfinished", "requestfailed"]) p.on(e, r => attente.delete(r.url().replace(B, "")));
  p.on("framenavigated", f => navs.push([Date.now() - t0, f.url().replace(B, "").slice(0, 40)])); p.on("pageerror", e => console.log("ERREUR", e.message));
  await p.goto(voie === "directe" ? `${B}/elu?${new URLSearchParams({ nom: `${d.prenom} ${d.nom}`, echelon: "france", role: "Député", niveau: "Assemblée nationale" })}` : `${B}/elus?f=deputes`, { waitUntil: "load" }).catch(e => console.log(e.message.split("\n")[0]));
  if (voie === "directe") await p.getByTestId("votes-depute").waitFor({ timeout: 25000 }).then(() => console.log(d.acteurRef, "votes visibles à", Date.now() - t0, "ms"), () => console.log(d.acteurRef, "votes ABSENTS"));
  await p.waitForTimeout(8000);
  console.log(d.acteurRef, voie, Object.values(req).reduce((a, b) => a + b, 0), "requêtes ; répétées :", JSON.stringify(Object.entries(req).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 5)), "; en attente :", [...attente].slice(0, 5).join(" "), "; navigations", JSON.stringify(navs.slice(0, 6)), navs.length);
  if (voie === "directe") { const t = (await p.locator("body").innerText()).replace(/\s+/g, " "); console.log("   ", t.slice(0, 700)); if (d === l[3]) await p.screenshot({ path: "cap/depute-direct.png", fullPage: true }); }
  await ctx.close();
}
await nav.close();
const e = await J("etat-donnees.json"); console.log("COMPTES", JSON.stringify(e.familles.find(f => f.cle === "comptes")));
