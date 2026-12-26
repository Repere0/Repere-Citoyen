import fs from "node:fs"; import { execSync } from "node:child_process";
execSync("curl -sSfL -o /tmp/b.xlsx https://www.banatic.interieur.gouv.fr/consultation/api/export/pregenere/telecharger/France && python3 -m venv /tmp/ve && /tmp/ve/bin/pip install -q openpyxl", { stdio: "pipe" });
fs.writeFileSync("/tmp/b.py", `
import openpyxl,json,os
d=json.load(open(os.environ['GITHUB_WORKSPACE']+'/mono/scripts/decoupage-idf.json'))
v={}
for c in d['communes']:
    for k in ('epci','ept'):
        if c.get(k): v.setdefault(c[k]['code'],[c[k]['nom'],set()])[1].add(c['codeInsee'])
w=openpyxl.load_workbook('/tmp/b.xlsx',read_only=True).worksheets[0]
H=None;R={};M={}
for r in w.iter_rows(values_only=True):
    if H is None:
        H=list(r)
        for i in range(0,len(H),8): print('S3 h',i,'|'.join(str(x) for x in H[i:i+8]))
        continue
    s=str(r[3])
    if s in v:
        if s not in R: R[s]=r
        M.setdefault(s,0); M[s]+= r[47]=='commune' or 0
print('S3 attendus',len(v),'trouves',len(R),'manquants',[ (k,v[k][0]) for k in v if k not in R])
for s,r in R.items(): print('S3 e',s,r[4],'|',r[5],'| pres',r[41:44],'| sieges',r[45],'membres',r[44],'attendu',len(v[s][1]),'communes',M[s],'| date',r[10],'| oui',''.join('1' if x=='OUI' else '0' if x=='NON' else '-' for x in r[51:]))
`); console.log(execSync("/tmp/ve/bin/python /tmp/b.py", { maxBuffer: 1e8 }).toString());
