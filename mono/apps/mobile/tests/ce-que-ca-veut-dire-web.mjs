/* « CE QUE ÇA VEUT DIRE » (porteur, 26/12/2026) : le premier terme difficile se déplie sous la phrase, sans quitter la page ; la définition est celle du
 * dictionnaire ; le lien mène à la fiche du mot. Et chaque page du budget s'ouvre sur une phrase, avant tout graphique.
 * Usage : node apps/mobile/tests/ce-que-ca-veut-dire-web.mjs http://localhost:8811 [dossier de captures] */
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/")("playwright");
const BASE = process.argv[2] || "http://localhost:8811", CAP = process.argv[3];
let echecs = 0; const ok = (c, m) => { console.log((c ? "ok    " : "ECHEC ") + m); if (!c) echecs++; };
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
await ctx.addInitScript(() => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true }));
  localStorage.setItem("repere.departement", JSON.stringify({ d: "77", c: "77288" })); });
const p = await ctx.newPage();
await p.goto(BASE + "/qui-decide", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
await p.getByRole("button", { name: /^Le conseil municipal\. Voir plus/ }).click(); await p.waitForTimeout(400);
const terme = p.getByTestId("ce-que-ca-veut-dire").first(), bouton = terme.getByRole("button");
ok(await bouton.getAttribute("aria-label") === "Ce que ça veut dire : Adjoint au maire", "Qui décide : le terme est nommé dans le lien");
ok(await bouton.getAttribute("aria-expanded") === "false" && await p.getByTestId("ce-que-ca-veut-dire-fiche").count() === 0, "replié à l'arrivée");
ok(((await bouton.boundingBox())?.height ?? 0) >= 44, "cible de 44 px au moins");
await bouton.click(); await p.waitForTimeout(300);
ok(new URL(p.url()).pathname === "/qui-decide" && (await p.getByTestId("ce-que-ca-veut-dire-fiche").innerText()).length > 80, "la définition se déplie sur place");
if (CAP) await p.screenshot({ path: `${CAP}/ce-que-ca-veut-dire.png` });
await p.getByRole("link", { name: /ouvrir dans le dictionnaire/ }).first().click(); await p.waitForTimeout(1200);
ok(new URL(p.url()).pathname === "/dictionnaire" && /Adjoint au maire/.test(await p.locator("body").innerText()), "le lien mène à la fiche du mot");
await p.goto(BASE + "/finances", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
const phrase = p.getByTestId("phrase-budget"), haut = (await phrase.boundingBox())?.y ?? 9999, chiffre = (await p.getByText(/^Dépenses \d{4}$/).first().boundingBox())?.y ?? 0;
/* 31/12/2026 (porteur) : la carte est la source unique du chiffre ; la comparaison vient DANS la carte, sous le chiffre (avant : une phrase au-dessus, 26/12). */
ok(/médiane des communes de sa taille/.test(await phrase.innerText().catch(() => "")) && haut > chiffre, `Budget : la comparaison sous le chiffre de la carte (${Math.round(chiffre)} px, puis ${Math.round(haut)} px)`);
await nav.close();
console.log(echecs ? `${echecs} échec(s)` : "« Ce que ça veut dire » : zéro échec");
process.exit(echecs ? 1 : 0);
