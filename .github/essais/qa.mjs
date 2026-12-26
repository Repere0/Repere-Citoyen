const B="https://repere-enq.pages.dev/"; const j=async u=>{const r=await fetch(B+u+"?x="+Date.now());return r.ok?r.json():{ko:r.status}};
const d=await j("data/resumes-clairs.json"); console.log("S1 résumés",JSON.stringify(d).slice(0,900));
const h=await (await fetch(B+"?x="+Date.now())).text(); console.log("S1 accueil",/La vie publique, près de chez vous/.test(h),/Quiz|quiz/.test(h));
const s=await j("data/scrutins-index.json"); console.log("S1 scrutins",s.total_publics,JSON.stringify([...new Set((s.scrutins||[]).map(x=>x.s))].slice(0,5)));
