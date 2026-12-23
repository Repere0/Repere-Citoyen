/* SANS JAVASCRIPT, le calendrier se lit et défile ; avec, l'écran est celui d'avant (ADR 0031, 23/12/2026). */
import { chromium } from "playwright";
import { avecSansJs, calendrier } from "../scripts/sans-js.mjs";
const URL_ = process.argv[2] || "http://localhost:8811", captures = process.argv[3];
const maintenant = new Date(), J = n => new Date(maintenant.getTime() + n * 864e5).toISOString().slice(0, 10);
const agendaAN = { source: { producteur: "Assemblée nationale (ESSAI)", licence: "Licence ouverte", url: "https://www.assemblee-nationale.fr/dyn/agenda", releve_le: J(0) },
  evenements: Array.from({ length: 12 }, (_, i) => ({ debut: `${J(i + 1)}T15:00`, fin: `${J(i + 1)}T18:00`, categorie: "Séance publique", titre: `ESSAI ${i + 1} Discussion de la proposition de loi relative à la simplification des démarches des communes et de leurs groupements` })) };
const b = await chromium.launch(); let rouge = 0;
const dire = (ok, t) => { console.log(`${ok ? "ok" : "ECHEC"} ${t}`); if (!ok) rouge++; };
const corps = avecSansJs(await (await fetch(URL_ + "/")).text(), calendrier({ agendaAN, maintenant }));
for (const [js, largeur] of [[false, 360], [false, 1280], [true, 390]]) {
  const ctx = await b.newContext({ javaScriptEnabled: js, viewport: { width: largeur, height: 800 }, serviceWorkers: "block" });
  const p = await ctx.newPage();
  await p.route(/\/a-venir$/, r => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: corps }));
  await p.goto(URL_ + "/a-venir");
  if (js) {
    await p.waitForFunction(() => !document.getElementById("ouverture") && document.getElementById("root").innerText.length > 50, null, { timeout: 30000 });
    dire(!(await p.locator("text=Page écrite le").count()), "avec JavaScript : la page écrite ne se montre pas");
  } else {
    dire(await p.locator("h1").isVisible(), `${largeur} px : le titre se voit`);
    dire(await p.locator("li").count() === 12, `${largeur} px : les douze rendez-vous`);
    dire(!(await p.locator("#ouverture").isVisible()), `${largeur} px : l'écran d'ouverture ne couvre rien`);
    const fin = p.locator("main > p").last(); await p.mouse.move(100, 400); await p.mouse.wheel(0, 20000); await p.waitForTimeout(300);
    const bt = await fin.boundingBox(); dire(bt && bt.y < 800 && bt.y >= 0, `${largeur} px : la page défile jusqu'au bout`);
    const lien = await p.locator("main a").first().boundingBox(); dire(lien.height >= 44, `${largeur} px : lien de 44 px (${Math.round(lien.height)})`);
    if (captures) { await p.mouse.wheel(0, -20000); await p.waitForTimeout(200); await p.screenshot({ path: `${captures}/sans-js-${largeur}.png` }); }
  }
  await ctx.close();
}
await b.close(); process.exit(rouge ? 1 : 0);
