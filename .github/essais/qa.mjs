import { execSync } from "node:child_process"; import fs from "node:fs";
let n=0; const dis=t=>console.log(`S${++n} ${t}`);
execSync("rm -rf /tmp/rp && git clone -q --depth 1 -b docs/phase-test https://github.com/Repere0/Repere-Citoyen.git /tmp/rp",{stdio:"ignore"});
const t=Date.now(); let o=""; try{o=execSync("node scripts/audit-matching.mjs --sortie /tmp/a.csv",{cwd:"/tmp/rp"}).toString();}catch(e){o=String(e.stdout)+" CODE "+e.status+" "+String(e.stderr).slice(-600);}
for(const l of o.split("\n").filter(Boolean))dis(l); dis(`${Date.now()-t} ms`); try{const c=fs.readFileSync("/tmp/a.csv","utf8").split("\r\n");dis(c.length+" lignes ; "+c.slice(0,3).join(" // "));}catch{}
