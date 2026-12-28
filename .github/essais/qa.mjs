import { createRequire } from "node:module";
let pw; try { pw = createRequire(process.cwd() + "/")("playwright"); } catch { pw = createRequire(process.cwd() + "/mono/")("playwright"); }
const nav = await pw.chromium.launch();
for (const [d, c, nom] of [["77", "77288", "Melun"], ["93", "93066", "Saint-Denis"], ["77", "77005", "Annet"]]) for (const l of [1440]) {
  const x = await nav.newContext({ viewport: { width: l, height: 900 } });
  await x.addInitScript(([d, c]) => { localStorage.setItem("repere.departement", JSON.stringify({ d, v: c, c })); localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true })); }, [d, c]);
  const p = await x.newPage(); let e = 0; p.on("pageerror", () => e++);
  await p.goto("https://repere-enq.pages.dev/finances?detail=1", { waitUntil: "networkidle" }); await p.waitForTimeout(2500);
  await p.getByRole("tab", { name: "Évolution" }).first().click().catch(() => {}); await p.waitForTimeout(2000);
  const pil = p.getByTestId("detail-annee-pilules").getByRole("tab"); const ans = await pil.allInnerTexts();
  const lu = async () => (await p.getByTestId("detail-annee-panneau").innerText().catch(() => "absent")).replace(/\s+/g, " ");
  const a = await lu(); if (ans.length) { await pil.first().click(); await p.waitForTimeout(300); }
  console.log(`S1 ${nom} ${l} années ${ans.join(",")} | ${a} | puis ${await lu()} | erreurs ${e}`); await x.close();
}
await nav.close();
