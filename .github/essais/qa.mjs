import { chromium } from "playwright";
import { createHash } from "node:crypto";
import fs from "node:fs";
const B = "https://repere-enq.pages.dev"; let rouges = 0;
const dire = (c, t) => { console.log((c ? "ok    " : "ECHEC ") + t); if (!c) rouges++; };
const essai = async (nom, f) => { try { await f(); } catch (e) { dire(false, `${nom} : ${String(e.message).split("\n")[0].slice(0, 200)}`); } };
const json = async c => (await fetch(`${B}/data/${c}`)).json();
/* 1. Aperçus de partage */
const UA = { WhatsApp: "WhatsApp/2.23.20.0", Slack: "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)", X: "Twitterbot/1.0" };
for (const page of ["/", "/presidentielle-2027", "/manifeste", "/repere-du-jour"]) for (const [n, ua] of Object.entries(UA)) await essai(`aperçu ${page}`, async () => {
  const r = await fetch(B + page, { headers: { "user-agent": ua } }), h = await r.text(), m = k => (new RegExp(`<meta (?:property|name)="${k}" content="([^"]*)"`).exec(h) || [])[1];
  const img = m("og:image"), i = img && await fetch(img, { headers: { "user-agent": ua } }), o = i ? (await i.arrayBuffer()).byteLength : 0;
  dire(r.status === 200 && m("og:title") && m("og:description") && i?.status === 200 && /^image\//.test(i.headers.get("content-type")) && o < 6e5, `${n} ${page} : « ${m("og:title")} », image ${i?.status} ${Math.round(o / 1024)} Ko, ${m("twitter:card")}`);
});
/* 2. Charge légère du hub : 300 lectures, 25 à la fois */
for (const u of ["/presidentielle-2027", "/data/presidentielle-2027/candidats.json"]) { const t = [], codes = {}; let n = 0;
  await Promise.all(Array.from({ length: 25 }, async () => { while (n < 300) { n++; const d = performance.now(); let c; try { const r = await fetch(B + u); await r.arrayBuffer(); c = r.status; } catch { c = "réseau"; } codes[c] = (codes[c] || 0) + 1; t.push(performance.now() - d); } }));
  t.sort((a, b) => a - b); dire(Object.keys(codes).join() === "200", `charge ${u} : ${JSON.stringify(codes)}, médiane ${Math.round(t[t.length >> 1])} ms, 95e centile ${Math.round(t[Math.floor(t.length * .95)])} ms`); }
/* 3. Données servies */
const emp = await json("empreintes.json"), chemins = Object.keys(emp.fichiers);
await essai("données", async () => {
  const idx = await json("index.json"); console.log("index", JSON.stringify(idx.build || {}).slice(0, 200), "| fichiers", chemins.length);
  for (const c of chemins.filter(x => /^(aides|etat-donnees|couverture|deputes-votes|paris|photos|senateurs|questions-r)/.test(x)).slice(0, 12)) { const t = Buffer.from(await (await fetch(`${B}/data/${c}`)).arrayBuffer()); dire(createHash("sha256").update(t).digest("hex") === emp.fichiers[c], `empreinte ${c} (${t.length} o)`); }
  const a = await json("aides-consultations.json"); console.log("aides", Object.entries(a).map(([k, v]) => `${k}:${Array.isArray(v) ? v.length : typeof v === "object" ? Object.entries(v || {}).map(([x, y]) => x + "=" + (Array.isArray(y) ? y.length : typeof y === "object" ? "{}" : String(y).slice(0, 30))).join(",") : v}`).join(" | ").slice(0, 700));
});
await essai("photos", async () => {
  const relues = JSON.parse(fs.readFileSync("photos-relues.json")), ecartees = Object.keys(relues.ecartees).map(x => x.replace(/ /g, "_"));
  let lus = 0, texte = ""; for (const c of chemins.filter(x => /photo/i.test(x) && x.endsWith(".json"))) { texte += decodeURIComponent((await (await fetch(`${B}/data/${c}`)).text()).replace(/%(?![0-9A-F]{2})/gi, "%25")).replace(/ /g, "_"); lus++; }
  const vues = ecartees.filter(x => texte.includes(x) || texte.includes(JSON.stringify(x).slice(1, -1))); dire(lus > 0 && !vues.length, `${ecartees.length} photos écartées, ${lus} fichiers lus : ${vues.length} encore servies ${vues.join(" ; ").slice(0, 300)}`);
  dire(relues.retenues.some(x => texte.includes(String(x).replace(/ /g, "_"))), "témoin : une photo retenue est bien trouvée par la même lecture");
});
await essai("état des données", async () => { const e = await json("etat-donnees.json"); { const a = e.familles.find(f => f.cle === 'aides-consultations'); console.log('aides :', a?.producteur, '|', a?.licence, '|', a?.url); } console.log('publication :', JSON.stringify(await json('publication.json'))); console.log(`état : ${e.genere_le}, ${e.familles.length} familles ;`, JSON.stringify(e.familles.filter(f => f.statut && f.statut !== "ok").map(f => [f.cle, f.statut, f.raisons])).slice(0, 700)); });
/* 4. Parcours sur vraies données */
const nav = await chromium.launch();
const ouvrir = async (c, W = 390) => { const ctx = await nav.newContext({ viewport: { width: W, height: 844 }, timezoneId: "Europe/Paris", locale: "fr-FR", acceptDownloads: true, serviceWorkers: "block" });
  await ctx.addInitScript(c => { localStorage.setItem("repere.profil", JSON.stringify({ prenomRepondu: true, mode: "clair", animationsReduites: true, alertes: [] })); if (c) localStorage.setItem("repere.departement", JSON.stringify(c)); Object.defineProperty(navigator, "share", { configurable: true, value: undefined }); }, c);
  const p = await ctx.newPage(); p.err = []; p.on("pageerror", e => p.err.push(e.message)); p.on("response", r => { if (r.status() >= 400 && r.url().startsWith(B)) p.err.push(r.status() + " " + r.url().slice(B.length)); }); return p; };
const COMMUNES = { Montreuil: { d: "93", c: "93048" }, Melun: { d: "77", c: "77288" }, Paris: { d: "75", c: "75056" }, Versailles: { d: "78", c: "78646" }, Cergy: { d: "95", c: "95127" } };
const ECRANS = ["/", "/chez-vous", "/argent", "/elus", "/a-venir", "/donnees-etat", "/sources", "/aides-consultations", "/semaine", "/repere-du-jour", "/deliberations"], SANS = ["/presidentielle-2027", "/candidats", "/manifeste", "/neutralite-2027", "/charte-de-refus", "/presidentielles-passees", "/senat-travaux", "/scrutins"];
for (const [nom, c] of [...Object.entries(COMMUNES).slice(0, 3), ["sans commune", null]]) { const p = await ouvrir(c);
  for (const u of c ? ECRANS : SANS) await essai(`${nom} ${u}`, async () => { p.err.length = 0; await p.goto(B + u, { waitUntil: "networkidle", timeout: 40000 }); await p.waitForTimeout(1200);
    const t = await p.locator("body").innerText(), large = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), faux = /\b(undefined|NaN|null)\b|\[object/.exec(t);
    dire(t.length > 200 && !large && !faux && !p.err.length, `${nom} ${u} : ${t.length} caractères ${faux ? "MOT " + faux[0] : ""} ${large ? "DÉBORDE" : ""} ${p.err.slice(0, 2).join(" ; ").slice(0, 200)}`);
    if (/donnees-etat|repere-du-jour|aides|semaine|manifeste|candidats|argent/.test(u)) await p.screenshot({ path: `cap/${nom}${u.replace(/\//g, "-")}.png` }); }); await p.context().close(); }
/* Un député, un sénateur : chronologie et dates réelles */
await essai("députés", async () => { const p = await ouvrir(null), l = Object.values((await json("deputes.json")).deputes).filter(d => d.acteurRef); for (const d of [l[3], l[200], l[430]]) { p.err.length = 0; await p.goto(`${B}/elu?${new URLSearchParams({ nom: `${d.prenom} ${d.nom}`, echelon: 'france', role: 'Député', niveau: 'Assemblée nationale' })}`, { waitUntil: "networkidle" }); await p.waitForTimeout(1500); const t = await p.locator("body").innerText(); console.log(`député ${d.acteurRef} : ${t.length} caractères, erreurs ${p.err.join(";").slice(0, 200)} | ${t.replace(/\s+/g, " ").slice(0, 160)}`); dire(/Publié récemment|vote/i.test(t) && !/Aucune commune n'est choisie/.test(t) && !p.err.length, `député ${d.acteurRef} : fiche ouverte en lien direct`); dire(!/Partager la fiche/.test(t), `député ${d.acteurRef} : aucun bouton de partage`); await p.screenshot({ path: `cap/depute-${d.acteurRef}.png` }); } });
/* Le bandeau de collecte (présent après #288) */
await essai("bandeau", async () => { const p = await ouvrir(null); await p.goto(B + "/donnees-etat", { waitUntil: "networkidle" }); const b = p.getByTestId("derniere-collecte"); console.log("bandeau :", await b.count() ? (await b.innerText()).replace(/\n/g, " / ") : "pas encore en ligne"); });
/* Aucun texte pré-écrit (porteur, 25/12/2026) */
await essai("partage", async () => { const p = await ouvrir({ d: "93", c: "93048" }); await p.addInitScript(() => { window.__copiesQa = []; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async t => { window.__copiesQa.push(t); } } }); });
  const d = Object.values((await json("deputes.json")).deputes).filter(x => x.acteurRef)[200];
  for (const u of ["/elus", "/scrutins", "/vote", "/argent", "/chez-vous", `/elu?${new URLSearchParams({ nom: `${d.prenom} ${d.nom}`, echelon: "france", role: "Député", niveau: "Assemblée nationale" })}`]) { const n = u.split("?")[0]; await p.goto(B + u, { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
    const boutons = await p.getByRole("button").evaluateAll(l => l.map(e => e.getAttribute("aria-label") || e.innerText)); const mauvais = boutons.filter(x => /citation|tweet|copier le texte/i.test(x) || (n !== "/argent" && /^Partager/.test(x)));
    const lien = p.getByRole("button", { name: "Copier le lien de cette page" }).first(); if (await lien.count()) await lien.click(); const c = await p.evaluate(() => window.__copiesQa.pop() || "");
    dire(!mauvais.length && c.startsWith(B + (n === "/argent" ? "/finances" : n)) && !/\s/.test(c), `partage ${n} : aucun texte prêt ${mauvais.join(";").slice(0, 100)}, « Copier le lien » donne ${c.slice(0, 60)}`);
    const src = p.getByRole("button", { name: /D'où vient cette information/ }).first(); if (await src.count()) { await src.click(); await p.waitForTimeout(500); dire(!/copier la citation|partager la citation/i.test(await p.locator("body").innerText()), `partage ${n} : la feuille de source n'offre aucune citation`); } }
  await p.context().close(); });
/* 26/12 : le parcours complet, en cliquant, sur le vrai site */
for (const W of [390, 1440]) await essai(`parcours ${W}`, async () => { const p = await ouvrir({ d: "93", c: "93048" }, W), clic = async (n, l, vu) => { try { await l().filter({ visible: true }).first().click({ timeout: 9000 }); await p.waitForTimeout(1500); if (vu) await vu().filter({ visible: true }).first().waitFor({ timeout: 9000 }); dire(!p.err.length, `parcours ${W} · ${n} (${p.url().slice(B.length, B.length + 50)}) ${p.err.splice(0).join(";").slice(0, 160)}`); } catch (e) { dire(false, `parcours ${W} · ${n} : ${String(e.message).split("\n")[0].slice(0, 120)}`); } };
  await p.goto(B + "/chez-vous", { waitUntil: "networkidle" });
  await clic("commune → qui décide", () => p.getByRole(W >= 1024 ? "link" : "tab", { name: /Qui décide/ }));
  await p.goto(B + "/elus", { waitUntil: "networkidle" }); await clic("élus → fiche", () => p.getByRole("button", { name: /, .*,/ }), () => p.getByRole("heading", { level: 1 }));
  await p.goto(B + "/scrutins", { waitUntil: "networkidle" }); await clic("Parlement → scrutin", () => p.getByRole("button", { name: /^Scrutin n°/ }), () => p.getByTestId("decompte-scrutin"));
  await p.goto(B + "/scrutins", { waitUntil: "networkidle" }); await clic("Parlement → tous les députés", () => p.getByTestId("tous-les-deputes"));
  await p.goto(B + "/senat-travaux", { waitUntil: "networkidle" }); dire((await p.locator("body").innerText()).length > 800, `parcours ${W} · travaux du Sénat`);
  await p.goto(B + "/presidentielle-2027", { waitUntil: "networkidle" });
  if (await p.getByRole("tab", { name: "Vérifier", exact: true }).count()) for (const o of ["Voter", "Pouvoirs", "Vérifier", "Élection"]) await clic(`2027 → ${o}`, () => p.getByRole("tab", { name: o, exact: true }));
  await clic("2027 → candidats", () => p.getByTestId("vers-candidats"), () => p.getByText("Candidats déclarés")); await p.context().close(); });
/* Les états d'erreur, provoqués ici seulement (requêtes coupées dans ce navigateur). */
const FICHE = d => `/elu?${new URLSearchParams({ nom: `${d.prenom} ${d.nom}`, echelon: "france", role: "Député", niveau: "Assemblée nationale" })}`;
await essai("états d'erreur", async () => { const l = Object.values((await json("deputes.json")).deputes).filter(x => x.acteurRef);
  for (const [nom, preparer, url, attendu] of [
    ["source indisponible", async p => p.context().route(/\/data\/scrutins(\/|\.json)/, r => r.abort()), FICHE(l[200]), /momentanément indisponibles/],
    ["correspondance impossible", async () => {}, FICHE({ prenom: "Essai", nom: "Introuvable" }), /limite vient de Repère|n'a pas pu être associ|pas pu/i],
    ["aucun vote publié", async () => {}, FICHE(l.find(x => x.acteurRef === "PA793134") || l[3]), /Aucun vote nominatif|Question écrite|Pour|Contre|Abstention/],
    ["donnée non publiée (délibérations)", async () => {}, "/deliberations", /ne publie|non publi|aucun jeu|pas dans nos données|n'a pas trouvé|format ouvert/i]]) {
    const p = await ouvrir({ d: "93", c: "93048" }); await preparer(p); await p.goto(B + url, { waitUntil: "load" }); await p.waitForTimeout(6000); const t = (await p.locator("body").innerText()).replace(/\s+/g, " ");
    dire(attendu.test(t) && !/undefined|NaN|\[object/.test(t), `état « ${nom} » : ${(attendu.exec(t) || ["phrase absente : " + t.slice(0, 260)])[0]}`); await p.context().close(); } });
/* Cartes en image : règles du 25/12 */
await essai("cartes", async () => { const p = await ouvrir({ d: "93", c: "93048" }); for (const [u, n] of [["/actus", 0], ["/argent", 1], ["/elections", 3], ["/repere-du-jour", 1]]) { await p.goto(B + u, { waitUntil: "networkidle" }); await p.waitForTimeout(1500); const c = await p.getByTestId("carte-story").allTextContents(), src = await p.getByTestId("carte-source").allTextContents();
    dire(c.length === n && src.every(x => /^Source : .*\d{1,2}(er)? \S+ 20\d\d/.test(x)), `cartes ${u} : ${c.length}, sources « ${src.join(" | ").slice(0, 160)} »`); } await p.context().close(); });
/* 5. Cinq cartes 9:16 de projets */
for (const [nom, c] of Object.entries(COMMUNES)) await essai(`carte ${nom}`, async () => { const p = await ouvrir(c); await p.goto(B + "/argent", { waitUntil: "networkidle" }); const ex = p.getByTestId("exemple-projet").first(); await ex.waitFor({ timeout: 20000 }); await ex.click();
  const f = p.getByTestId("fiche-projet"); await f.waitFor({ timeout: 10000 }); await f.getByRole("button", { name: /artager/ }).first().click(); await p.waitForTimeout(600);
  const [d] = await Promise.all([p.waitForEvent("download", { timeout: 25000 }), p.getByRole("button", { name: "Partager avec une autre application" }).click()]); await d.saveAs(`cap/carte-${nom}.png`);
  const o = fs.readFileSync(`cap/carte-${nom}.png`); dire(o.readUInt32BE(16) === 1080 && o.readUInt32BE(20) === 1920, `carte ${nom} : ${o.readUInt32BE(16)} x ${o.readUInt32BE(20)}, ${Math.round(o.length / 1024)} Ko`); await p.context().close(); });
await nav.close(); console.log(rouges ? `${rouges} écart(s)` : "QA : zéro écart"); process.exit(rouges ? 1 : 0);
