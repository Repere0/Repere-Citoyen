/* ESSAI (porteur, 25/12/2026), lecture seule : décisions du Conseil constitutionnel sur les résultats de chaque tour depuis 1965. Rien n'est publié. */
const UA = { "user-agent": "repere-citoyen (essai, lecture seule)" };
const net = s => s.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;|\u00a0|\u202f/g, " ").replace(/&#0?39;|&rsquo;/g, "'").replace(/&eacute;/g, "é").replace(/\s+/g, " ").trim();
const LISTE = { 1965: [6, 10], 1969: [20, 22], 1974: [30, 31, 32, 33], 1981: [45, 47], 1988: [56, 57, 58, 59, 60], 1995: [79, 80, 81, 82], 2002: [109, 110, 111], 2007: [139, 140, 141], 2012: [152, 153, 154], 2017: [169, 170, 171], 2022: [195, 196, 197] };
for (const [a, nums] of Object.entries(LISTE)) for (const n of nums) {
  const c = +a < 2000 ? a.slice(2) + n : a + n, u = `https://www.conseil-constitutionnel.fr/decision/${a}/${c}PDR.htm`;
  try {
    const r = await fetch(u, { headers: UA }), t = net(await r.text());
    const titre = (t.match(/Décision n° ?[\d-]+ PDR du [^[]{5,40}/) || [""])[0].slice(0, 60), i = t.search(/[ÉE]lecteurs inscrits|Inscrits/);
    console.log(`CC ${a}-${n} | ${r.status} | ${r.url} | ${titre} | ${i < 0 ? "pas de tableau : " + (t.match(/(relative|Proclamation|Liste)[^.]{0,90}/) || [""])[0] : t.slice(i, i + 260)}`);
  } catch (e) { console.log(`CC ${a}-${n} | ECHEC ${e.message}`); }
  await new Promise(r => setTimeout(r, 1500));
}
for (const slug of ["candidats-a-lelection-presidentielle-2027-liste-partis-et-sources", "candidats-a-lelection-presidentielle-2027-liste-statut-date-de-chaque-candidature-parti-et-famille-politique"]) try {
  const d = await (await fetch(`https://www.data.gouv.fr/api/1/datasets/${slug}/`, { headers: UA })).json();
  for (const r of d.resources.filter(r => /csv/i.test(r.format)).slice(0, 2)) { console.log("CSV", slug.slice(-30), r.title); for (const l of (await (await fetch(r.url, { headers: UA })).text()).split("\n").slice(0, 60)) console.log("L", l.slice(0, 420)); }
} catch (e) { console.log("CSV ECHEC", e.message); }
