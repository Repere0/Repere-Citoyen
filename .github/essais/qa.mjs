import fs from "node:fs"; import { execSync } from "node:child_process";
let n=0; const dis=t=>console.log(`S${++n} ${t}`); const j=async u=>(await fetch(u)).json();
execSync("pip install -q openpyxl 2>/dev/null || pip install -q --break-system-packages openpyxl",{stdio:"ignore"});
fs.writeFileSync("/tmp/x.py",`import openpyxl,sys,re,collections
wb=openpyxl.load_workbook(sys.argv[1],data_only=True)
for w in wb.worksheets:
  R=[x for x in w.iter_rows(values_only=True) if any(c is not None for c in x)]
  print("F",w.title,len(R),"types",collections.Counter(tuple(type(c).__name__ for c in r[:5]) for r in R).most_common(8))
  k=[r for r in R if re.search(r"retir|report|rejet|ajourn|annul|suppr|sans objet|information|voeu|vœu",str(r),re.I) ]
  for r in k[:14]: print("K",[str(c)[:110] for c in r if c is not None][:8])
  for r in [r for r in R if r[1] is None or r[2] is None][:6]: print("V",[str(c)[:70] for c in r if c is not None])
  for r in R[-3:]: print("Q",[str(c)[:110] for c in r if c is not None][:17])
`);
for(const s of ["deliberations-2016","deliberations-2017","deliberations-2018","deliberations-du-conseil-municipal-de-rambouillet-2025","deliberations-du-conseil-municipal-de-rambouillet-2026"]){const d=await j(`https://www.data.gouv.fr/api/1/datasets/${s}/`);const r=d.resources.find(r=>/xls/i.test(r.format));const b=Buffer.from(await (await fetch(r.url)).arrayBuffer());fs.writeFileSync("/tmp/f.xlsx",b);dis(`${s} ${b.length} octets ${r.url}`);dis(execSync("unzip -l /tmp/f.xlsx | grep -E 'sheet|shared|styles'").toString().replace(/\n/g," | "));dis("xml "+execSync("unzip -p /tmp/f.xlsx xl/worksheets/sheet"+(/ramb/.test(s)?2:1)+".xml | head -c 1800 | tail -c 1000").toString().replace(/\n/g," "));for(const l of execSync("python3 /tmp/x.py /tmp/f.xlsx").toString().split("\n").filter(Boolean))dis(l.slice(0,700));}
