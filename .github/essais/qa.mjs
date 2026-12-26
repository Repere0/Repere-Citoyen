import { createRequire } from "node:module";
let pw; try { pw = createRequire(process.cwd() + "/")("playwright"); } catch { pw = createRequire(process.cwd() + "/mono/")("playwright"); }
const B = "https://repere-enq.pages.dev", nav = await pw.chromium.launch();
const L = [["/scrutins","t1"],["/candidats","t2"],["/senat-travaux","t3"],["/recherche","t4"],["/elus","t5"],["/chez-vous","t6"],["/qui-decide","t7"],["/a-venir","t8"],["/deliberations","t9","94076"],["/semaine","t10"],["/donnees-etat","t11"],["/","t12"],
 ["/","o1",,1],["/chez-vous","o2",,1],["/finances","o3",,1],["/qui-decide","o4",,1],["/scrutins","o5",,1],["/a-venir","o6",,1],["/presidentielle-2027","o7",,1],["/senat-travaux","o8",,1]];
for (const [ch, n, com = "77288", pc] of L) {
  const c = await nav.newContext({ viewport: pc ? { width: 1440, height: 900 } : { width: 390, height: 844 }, isMobile: !pc, timezoneId: "Europe/Paris" });
  await c.addInitScript(com => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "sombre", animationsReduites: true, alertes: [] })); localStorage.setItem("repere.departement", JSON.stringify({ d: com.slice(0,2), c: com })); }, com);
  const p = await c.newPage(); await p.goto(B + ch, { waitUntil: "networkidle" }).catch(() => {}); await p.waitForTimeout(3000);
  if (!pc) { await p.setViewportSize({ width: 390, height: 2000 }); await p.waitForTimeout(700); }
  await p.screenshot({ path: `cap/${n}.png` }); console.log("S1 " + n);
  if (n === "t5") { await p.setViewportSize({ width: 390, height: 844 }); await p.goto(B + "/elus?f=senateurs", { waitUntil: "networkidle" }); await p.waitForTimeout(2000); await p.getByRole("button", { name: /, .*/ }).filter({ hasText: /\w/ }).nth(8).click().catch(() => {}); await p.waitForTimeout(3000); await p.setViewportSize({ width: 390, height: 2200 }); await p.waitForTimeout(700); await p.screenshot({ path: "cap/t13.png" }); console.log("S1 t13 " + p.url().slice(0, 60)); }
  await c.close();
}
await nav.close();
