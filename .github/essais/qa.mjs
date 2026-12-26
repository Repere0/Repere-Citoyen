import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/mono/apps/mobile/tests/x.mjs")("playwright");
const B="https://repere-enq.pages.dev"; let n=0; const dis=(ok,t)=>console.log(`S${++n} ${ok?"ok":"ECHEC"} ${t}`);
const b=await chromium.launch(); const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:"block"});
await c.addInitScript(()=>{localStorage.setItem("repere.profil",JSON.stringify({prenomRepondu:true,mode:"clair",animationsReduites:true}));localStorage.setItem("repere.departement",JSON.stringify({d:"77",c:"77288"}));});
const p=await c.newPage(); const err=[]; p.on("pageerror",e=>err.push(e.message));
const lire=async u=>{await p.goto(B+u,{waitUntil:"networkidle"});await p.waitForTimeout(2500);return p.locator("body").innerText();};
const j=async f=>(await fetch(B+"/data/deliberations/"+f)).json(); const cs={};
for(const d of ["77","78","91","92","93","94"]){const f=await j(d+".json");for(const x of f.decisions)if(x.insee){const c=cs[x.insee]??={n:0,a:"9",b:"0",l:(f.licences||{})[x.insee]};c.n++;if(x.date<c.a)c.a=x.date;if(x.date>c.b)c.b=x.date;}}
dis(Object.keys(cs).length===18,Object.keys(cs).length+" communes"); for(const k of ["93045","77390","78517","94059","93064"])dis(!!cs[k],k+" "+JSON.stringify(cs[k])); dis(Object.values(cs).every(c=>c.l),"sans licence : "+Object.entries(cs).filter(([,c])=>!c.l).map(([k])=>k));
await c.addInitScript(()=>localStorage.setItem("repere.departement",JSON.stringify({d:"78",c:"78517"})));
let t=await lire("/deliberations"); dis(/Délibérations publiées/.test(t)&&/La plus récente/.test(t),(t.match(/\d+ délibérations du conseil[^\n]*/)||[""])[0]); dis(!/élus présents/i.test(t)&&/Source : /.test(t),(t.match(/Source : délib[^\n]{0,160}/)||[""])[0]);
dis(err.length===0,"erreurs JavaScript : "+err.length+" "+err.slice(0,2).join(" | ").slice(0,150)); await b.close();
