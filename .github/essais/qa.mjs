import fs from "node:fs"; import { execSync } from "node:child_process";
execSync("curl -sSfL -o /tmp/d.zip https://data.assemblee-nationale.fr/static/openData/repository/17/loi/dossiers_legislatifs/Dossiers_Legislatifs.json.zip && mkdir -p /tmp/dl && cd /tmp/dl && unzip -qo ../d.zip", { stdio: "pipe" });
const D = "/tmp/dl/json/document", L = []; const pro = {}, form = {}, org = {}, fam = {};
for (const f of fs.readdirSync(D)) { const x = JSON.parse(fs.readFileSync(D + "/" + f)).document, t = x.classification?.type?.code || ""; if (!/^RAPP|^AVIS|^RINF/.test(t)) continue; L.push(x); const s = t + "/" + (x.classification.sousType?.code || "-") + "/" + (x.classification.sousType?.libelle || ""); form[s] = (form[s] || 0) + 1; pro[x.provenance + "|" + x.denominationStructurelle] = (pro[x.provenance + "|" + x.denominationStructurelle] || 0) + 1; const c = x.classification?.famille?.classe?.libelle + "|" + x.classification?.famille?.depot?.libelle; fam[c] = (fam[c] || 0) + 1; const l = x.uid.slice(0, 12); org[l] = (org[l] || 0) + 1; }
console.log("S2 types", JSON.stringify(form)); console.log("S2 prov", JSON.stringify(pro)); console.log("S2 famille", JSON.stringify(fam)); console.log("S2 uid", JSON.stringify(org));
const ech = {}; for (const x of L) { const k = x.uid.replace(/\d+$/, ""); (ech[k] ||= []).push(x); }
for (const [k, v] of Object.entries(ech)) { const x = v[v.length - 1]; console.log("S2 ex", k, x.uid, x.cycleDeVie.chrono.dateDepot, "|", x.cycleDeVie.chrono.datePublicationWeb, "|", x.titres.titrePrincipalCourt.slice(0, 200), "|", JSON.stringify(x.auteurs).slice(0, 300), "|", JSON.stringify(x.organesReferents), "|", x.dossierRef);
  for (const u of [`https://www.assemblee-nationale.fr/dyn/opendata/${x.uid}.pdf`, `https://www.assemblee-nationale.fr/dyn/opendata/${x.uid}.html`, `https://www.assemblee-nationale.fr/dyn/17/dossiers/${x.dossierRef}`, `https://www.assemblee-nationale.fr/dyn/docs/${x.uid}.raw`]) try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); console.log("S2 http", r.status, r.headers.get("content-type"), u); } catch (e) { console.log("S2 http", e.message, u); } }
const long = L.map(x => x.titres.titrePrincipal.length).sort((a, b) => a - b); console.log("S2 titres median", long[long.length >> 1], "max", long.at(-1));
// Rambouillet
for (const s of ["deliberations-du-conseil-municipal-de-rambouillet-2026", "deliberations-du-conseil-municipal-de-rambouillet-2025"]) { const d = await (await fetch(`https://www.data.gouv.fr/api/1/datasets/${s}/`)).json(); for (const r of d.resources) { fs.writeFileSync("/tmp/r.xlsx", Buffer.from(await (await fetch(r.url)).arrayBuffer())); console.log("S1 xlsx", s, r.url, execSync(`python3 - <<'P'
import zipfile,re
z=zipfile.ZipFile('/tmp/r.xlsx');print([ (i.filename,i.file_size) for i in z.infolist()])
ss=[re.sub('<[^>]+>','',x) for x in re.findall('<si>(.*?)</si>',z.read('xl/sharedStrings.xml').decode(),re.S)] if 'xl/sharedStrings.xml' in z.namelist() else []
sh=z.read('xl/worksheets/sheet1.xml').decode();rows=re.findall('<row.*?</row>',sh,re.S);print(len(rows),ss[:40]);print(rows[0][:600]);print(rows[min(2,len(rows)-1)][:900])
P`).toString().replace(/\n/g, "\nS1 ")); } }
// BANATIC
const b = Buffer.from(await (await fetch("https://www.banatic.interieur.gouv.fr/consultation/api/export/pregenere/telecharger/France", { signal: AbortSignal.timeout(120000) })).arrayBuffer()); fs.writeFileSync("/tmp/b.xlsx", b); console.log("S3 poids", b.length, b.slice(0, 2).toString());
fs.writeFileSync("/tmp/b.py", `
import subprocess,sys
subprocess.run([sys.executable,'-m','pip','install','-q','--break-system-packages','openpyxl'],check=True)
import openpyxl
w=openpyxl.load_workbook('/tmp/b.xlsx',read_only=True)
for s in w.worksheets:
    n=0
    for r in s.iter_rows(values_only=True):
        n+=1
        if n<=2: print('S3',s.title,'|',n,'|',[str(c)[:45] for c in r][:400])
        elif len(r)>4 and any(str(c) in('200057974','249100546') for c in r[:12]): print('S3 ligne',[str(c)[:40] for c in r][:400])
    print('S3',s.title,'lignes',n)
`); console.log(execSync("python3 /tmp/b.py", { maxBuffer: 1e8 }).toString());
const cc = await (await fetch("https://static.data.gouv.fr/resources/base-nationale-sur-les-intercommunalites/20250203-144130/codes-competences.csv")).text(); console.log("S3 comp " + cc.split("\n").slice(0, 200).join("\nS3 comp ").slice(0, 16000));
