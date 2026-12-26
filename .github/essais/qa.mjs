import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/mono/apps/mobile/tests/x.mjs")("playwright");
const B="https://repere-enq.pages.dev"; let n=0; const dis=(ok,t)=>console.log(`S${++n} ${ok?"ok":"ECHEC"} ${t}`);
const b=await chromium.launch(); const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:"block"});
await c.addInitScript(()=>{localStorage.setItem("repere.profil",JSON.stringify({prenomRepondu:true,mode:"clair",animationsReduites:true}));localStorage.setItem("repere.departement",JSON.stringify({d:"77",c:"77288"}));});
const p=await c.newPage(); const err=[]; p.on("pageerror",e=>err.push(e.message));
const lire=async u=>{await p.goto(B+u,{waitUntil:"networkidle"});await p.waitForTimeout(2500);return p.locator("body").innerText();};
const j=async f=>(await fetch(B+"/data/deliberations/"+f+"?x="+Date.now())).json(); const cs={},sl=[];
for(const d of ["77","78","91","92","93","94"]){const f=await j(d+".json");sl.push(...(f.sans_licence||[]));for(const x of f.decisions)if(x.insee){const c=cs[x.insee]??={n:0,b:"0",l:(f.licences||{})[x.insee]};c.n++;if(x.date>c.b)c.b=x.date;}}
dis(Object.keys(cs).length===16&&!cs["91340"]&&!cs["77326"],Object.keys(cs).length+" communes, sans Lisses ni Nandy"); dis(Object.values(cs).every(c=>c.l),"toutes ont une licence"); for(const k of ["94016","77296","91286","91086"])dis(!!cs[k],k+" "+JSON.stringify(cs[k])); dis(sl.length>0,"notées sans licence : "+sl.join(" "));
const voir=async(d,c)=>{const x=await b.newContext({viewport:{width:390,height:844},serviceWorkers:"block"});await x.addInitScript(([d,c])=>{localStorage.setItem("repere.profil",JSON.stringify({prenomRepondu:true,mode:"clair",animationsReduites:true}));localStorage.setItem("repere.departement",JSON.stringify({d,v:c,c}));},[d,c]);const q=await x.newPage();await q.goto(B+"/deliberations",{waitUntil:"networkidle"});await q.waitForTimeout(2500);const t=await q.locator("body").innerText();await x.close();return t;};
let t=await voir("91","91340"); dis(/Lisses/.test(t)&&/sans déclarer de licence/.test(t),"Lisses : l'écran dit pourquoi"); t=await voir("94","94016"); dis(/d'autres en ligne sans déclarer/.test(t),"Cachan : "+(t.match(/\d+ délibérations du conseil[^\n]*/)||[""])[0]);
t=await lire("/correction"); dis(/adresse est temporaire/.test(t),"/correction : adresse temporaire"); t=await lire("/mentions-legales"); dis(/adresse est temporaire/.test(t)&&!/Pinard/.test(t),"mentions légales : adresse temporaire, aucun nom"); t=await lire("/incidents"); dis(/Lisses et de Nandy/.test(t),"/incidents");
dis(err.length===0,"erreurs JavaScript : "+err.length+" "+err.slice(0,2).join(" | ").slice(0,150)); await b.close();
