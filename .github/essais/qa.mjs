import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/mono/apps/mobile/tests/x.mjs")("playwright");
const B="https://repere-enq.pages.dev"; let n=0; const dis=t=>console.log(`S${++n} ${t}`);
const b=await chromium.launch(); const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:"block",hasTouch:false});
await c.addInitScript(()=>{localStorage.setItem("repere.profil",JSON.stringify({prenomRepondu:true,mode:"sombre",animationsReduites:true}));if(!localStorage.getItem("repere.departement"))localStorage.setItem("repere.departement",JSON.stringify({d:"77",v:"77288",c:"77288"}));});
const p=await c.newPage(); const va=async(u,t=2500)=>{await p.goto(B+u,{waitUntil:"networkidle"}).catch(()=>{});await p.waitForTimeout(t);};
const h=()=>p.evaluate(()=>{const s=[...document.querySelectorAll("*")].filter(e=>e.scrollHeight>e.clientHeight+40&&e.clientHeight>500&&/auto|scroll/.test(getComputedStyle(e).overflowY)).sort((a,b)=>b.scrollHeight-a.scrollHeight)[0];return s?s.scrollHeight:document.body.scrollHeight;});
const y=async s=>{const e=p.locator(s).filter({visible:true}).first();return await e.count()?Math.round((await e.boundingBox())?.y??-1):-1;};
const deb=async(k=230)=>(await p.locator("main,[role=main]").filter({visible:true}).last().innerText().catch(()=>p.locator("body").innerText())).replace(/\s+/g," ").slice(0,k);
const R=["/","/chez-vous","/finances","/a-venir","/outils","/qui-decide","/scrutins","/deliberations","/senat-travaux","/presidentielle-2027","/candidats","/elections","/elus?f=deputes","/elus?f=senateurs","/aides-consultations","/demarches","/dictionnaire","/procedure","/donnees-etat","/sources","/presidentielles-passees","/quiz","/recherche","/semaine","/repere-du-jour","/pour-vous","/groupe?g=RN","/elu?nom=Aude%20Luquet&echelon=france&niveau=Assembl%C3%A9e%20nationale&role=D%C3%A9put%C3%A9e&institution=Assembl%C3%A9e%20nationale"];
for(const u of R){await va(u);dis(`${u.slice(0,40)} h=${await h()} :: ${await deb()}`);}
await va("/senat-travaux");dis("SENAT titre "+await y('[data-testid="titre-senat-travaux"]')+" cat "+await y('[data-testid="categories-senat"]')+" filtres "+await y('[data-testid="barre-filtres"]')+" carte "+await y('[data-testid="carte-travail"],[data-testid="carte-dossier"]'));
await p.getByTestId("cat-enquetes").click();await p.waitForTimeout(1500);dis("SENAT enquêtes carte "+await y('[data-testid="carte-travail"],[data-testid="carte-dossier"]'));
await p.getByTestId("recherche-senat").fill("loi");await p.waitForTimeout(500);
await va("/deliberations");dis("DELIB Melun "+await deb(400));
await p.evaluate(()=>localStorage.setItem("repere.departement",JSON.stringify({d:"94",v:"94076",c:"94076"})));await va("/deliberations");dis("DELIB Villejuif premier "+await y('[data-testid="deliberation"]')+" recherche "+await y('[data-testid="deliberations-recherche"]')+" h "+await h());
await p.evaluate(()=>localStorage.setItem("repere.departement",JSON.stringify({d:"77",v:"77288",c:"77288"})));await va("/finances");await p.getByTestId("voir-projets").click();await p.waitForTimeout(1200);dis("PROJETS premier "+await y('[data-testid="ligne-projet"]')+" recherche "+await y('[data-testid="recherche-projets"]'));
// sénateurs : hauteur
const s=await (await fetch(B+"/data/senateurs.json")).json();for(const x of s.senateurs.filter((_,i)=>i%60===7)){await va("/senateur?m="+x.id);dis("SENATEUR h="+await h()+" recents y="+await y('[data-testid="faits-recents"]')+" verifier y="+await y('[data-testid="ou-verifier"]'));}
const d=await (await fetch(B+"/data/deputes.json")).json();for(const [k,x] of Object.entries(d.deputes).filter((_,i)=>i%140===9)){await va("/elu?"+new URLSearchParams({nom:x.prenom+" "+x.nom,echelon:"france",niveau:"Assemblée nationale",role:"Député",institution:"Assemblée nationale"}));const ov=await p.getByText("Où vérifier",{exact:true}).first().boundingBox().catch(()=>null);dis("DEPUTE "+k+" h="+await h()+" où vérifier y="+Math.round(ov?.y||-1)+" "+(await deb(500)));}
await b.close();
