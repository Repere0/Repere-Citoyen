import { createRequire } from "node:module";
let pw; try { pw = createRequire(process.cwd() + "/")("playwright"); } catch { pw = createRequire(process.cwd() + "/mono/")("playwright"); }
const nav = await pw.chromium.launch();
for (const l of [390, 1440]) { const p = await nav.newPage({ viewport: { width: l, height: 900 } }); let e = 0; p.on("pageerror", () => e++);
  await p.goto("https://repere-enq.pages.dev/dictionnaire", { waitUntil: "networkidle" }); await p.waitForTimeout(2500);
  const n = async t => p.getByTestId(t).count(); const t = await p.locator("body").innerText();
  console.log(`S1 ${l} mots ${await n("dico-entree")} sourcés ${await n("dico-reference")} sans ${await n("dico-sans-source")} erreurs ${e} faux ${/pas élus directement|avant le début de l'exercice|versement relève des départements|maladie des salariés,/.test(t)} partis-dates ${/fondé en 19|congrès de Tours|sous le nom de Front/.test(t)} corrigés ${/15 avril/.test(t)} ${/À partir de 1 000/.test(t)}`); }
await nav.close();
