import a from 'node:assert/strict';import {createPrefixMemory} from './prefix-memory.mjs';
const s=(begin,peer='a',source='directed',vals=[4,14,14,8,4])=>({observer:'a',peer,epoch:0,scene:'v',begin,first:begin+15,last:begin+vals.length*15,end:begin+(vals.length+1)*15,source,offsets:[0],samples:vals.map((value,i)=>({t:begin+15*(i+1),value}))});
const m=createPrefixMemory('a',0,'v'),proof=(s,event,command)=>({actor:'a',epoch:0,scene:'v',end:s.end,event,command}),q=s(400,'b','local',[4,14,14,8]);
a.equal(m.recognize(q).label,null);
for(const [i,label,vals] of [[1,'pull',[4,14,14,8,4]],[2,'strike',[4,5,22,5,4]],[3,'pull',[4,14,14,8,4]]]){let r=s((i-1)*100,'a','directed',vals);a(m.remember(r,proof(r,i,label)));}
a.equal(m.recognize(q).label,'pull');a.equal(m.recognize(q,{directedOnly:true}).label,'pull');a.equal(m.recognize({...q,offsets:[0,1]}).label,null);a.equal(m.recognize({...q,samples:[]}).label,null);a.equal(m.recognize({...q,peer:'a'}).reason,'scope-or-onset');
a.equal(m.recognize({...q,offsets:[0,1,2]}).reason,'scope-or-onset');m.close();a.equal(m.recognize(q).label,null);
console.log('Only strictly prior own full sequences; consistent onset, blank, masked, scope, directed-only, unknown alignment and retirement guards passed');
