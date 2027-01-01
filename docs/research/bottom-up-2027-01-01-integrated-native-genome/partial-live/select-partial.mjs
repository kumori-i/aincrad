import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const panel=process.argv[2],i=Number(process.argv[3]),caseName=panel==='repeated'?'repeated'+i:'seed'+i,root=panel==='repeated'?'../native-repeated-source/':'../native-seeded-habitat/',read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),norm=z=>structuredClone(z).map(n=>{n.discovery.changeMemory.worldId='fresh-world-identity';return n;});
a(['seeded','repeated'].includes(panel));a([0,1].includes(i));
const s=read(root+'fresh/'+panel+'-admission-withheld-'+i+'.json'),w=read('fresh/'+panel+'-partial-shadow-'+i+'.json');
const off=read(panel==='repeated'&&i===1?'../native-source-inquiry/partial-source-repeated1.json':'../native-source-inquiry/partial-source-repeated0-seed0-seed1.json').results[caseName];
let checks=0;const hashes={};a.deepEqual(Object.keys(w).filter(k=>!['partialOffers','partialActivated'].includes(k)).sort(),Object.keys(s).sort());checks++;
for(const f of Object.keys(s)){const x=f==='final'?norm(s[f]):s[f],y=f==='final'?norm(w[f]):w[f];a.deepEqual(y,x,f);hashes[f]=hash(x);checks++;}
a.equal(w.partialActivated,false);checks++;
const project=x=>Object.fromEntries(['t','actor','at','scope','body','proposal'].map(k=>[k,x[k]]));a.deepEqual(w.partialOffers.map(project),off.gates);checks++;
for(const p of w.partialOffers){a.equal(p.selected,0);a.deepEqual(p.actual,p.proposal.base.action);checks+=2;}
const selection=w.partialOffers.length?project(w.partialOffers[0]):null;
fs.writeFileSync('partial-selection.json',JSON.stringify(selection,null,2)+'\n');
const out={checks,panel,i,exactFields:Object.keys(hashes).length,ordinaryHash:hash(hashes),offers:w.partialOffers.length,selection};
fs.writeFileSync('partial-shadow-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,panel,i,exactFields:out.exactFields,offers:out.offers,selection:selection?{t:selection.t,actor:selection.actor,source:selection.proposal.choice.action.targetId,motor:selection.proposal.choice.action.type}:null},null,2));
