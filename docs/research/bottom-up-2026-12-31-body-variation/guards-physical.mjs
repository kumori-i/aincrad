import a from 'node:assert/strict';
const summaries=[];
for(const law of ['apple','berry']){
 const prefix='./'+law+'-law/source/src/';
 const {ECOLOGY_MATERIALS}=await import(prefix+'ecology-config.js'),{createNpc}=await import(prefix+'npc-state.js'),{ingestMaterial,tickPhysiology}=await import(prefix+'biology.js');
 const base=(await import('../native-genome-lifecycle/source/src/ecology-config.js')).ECOLOGY_MATERIALS;
 for(const type of Object.keys(base)){
  const {toxicity,...rest}=ECOLOGY_MATERIALS[type],{toxicity:bt,...other}=base[type];a.deepEqual(rest,other);
  a.equal(toxicity,type===law?.25:bt);
 }
 for(const type of ['apple','berry']){
  const n=createNpc({id:'aster',mode:'discovery',seed:75700}),m=ECOLOGY_MATERIALS[type],f=30/m.massGrams;
  const input=ingestMaterial(n,{massGrams:30,energyKcal:m.energyKcal*f,waterMl:m.waterMl*f,digestHours:m.digestHours,toxicity:m.toxicity??0},{objectId:'private-test-material',actionId:1,source:'sampled'});
  a(input.ok);a.equal(n.physiology.feedback.length,0);
  for(let t=1;t<=480;t++){n.elapsed+=1;tickPhysiology(n,1,{hour:8,feltTemperature:18});}
  const obs=n.physiology.feedback.filter(x=>x.ingestionId===input.ingestionId);
  a(obs.length>0);a.equal(obs.some(x=>x.effect==='discomfort'),type===law);
  a(obs.every(x=>x.at>0));a(n.physiology.health>95);
  summaries.push({law,type,feedback:obs.map(x=>({effect:x.effect,pain:x.pain,at:x.at})),health:n.physiology.health});
 }
}
console.log(JSON.stringify(summaries,null,2));console.log('Counterbalanced simulator-only material parameters, delayed actual physiological feedback, and mild consequence guards passed');
