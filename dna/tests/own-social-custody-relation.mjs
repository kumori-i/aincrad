import a from 'node:assert/strict';import {positiveCustodyRelation as relation,observedCustodyChanges as changes,createOwnSocialCustodyRelation as create} from '../experimental/own-social-custody-relation.mjs';
const s={actor:'a',session:'s',scene:'v',epoch:1},p={x:0,y:0},bp={x:20,y:0},look={shape:'round',color:'red',texture:'smooth'};
const scene=id=>({id,scene:'v',motion:'still',count:1,appearance:look,position:p}),grip=(id,pos)=>({slot:0,visibility:'occupied',position:pos,body:{id,appearance:look}});
function frame(t,id,rel,who='own'){const f={...s,t,awake:true,position:p,objects:rel==='scene'?[scene(id)]:[],own:{id:'a',position:p,grips:[],handling:{visibility:'still'}},peer:{id:'b',position:bp,grips:[],handling:{visibility:'still'}}};if(rel==='body')f[who].grips=[grip(id,who==='own'?p:bp)];return f;}
let allow=true;const m=create(s,(_s,e)=>allow?e:null),e=(id,i,delta,completion)=>({...s,target:id,event:i,delta,completion,paid:1,kind:'own-paid-contact-delta'});
const q=(id,t,from,to,who='peer')=>[frame(t,id,from,who),frame(t+15,id,to,who)];
let [x,y]=q('new',15,'scene','body');a.equal(relation(s,x,y,'peer','new').record.relation,'scene-body');a.equal(m.forecast(x,y,'peer','new').supported,false);a.equal(changes(s,x,y,'peer').length,1);
for(let i=0;i<4;i++){const id='a'+i,t=100+40*i;const [u,v]=q(id,t,'scene','body','own');const z=m.remember(u,v,id,e(id,i+1,1,t+10));a.ok(z.record);}
for(let i=0;i<4;i++){const id='r'+i,t=300+40*i;const [u,v]=q(id,t,'body','scene','own');a.ok(m.remember(u,v,id,e(id,5+i,-1,t+10)).record);}
[x,y]=q('new',500,'scene','body');let z=m.forecast(x,y,'peer','new');a.equal(z.delta,1);a.equal(z.local.distinct,4);a.equal(z.probabilities[2],5/7);a.ok(z.base.probabilities[2]<z.probabilities[2]);a.equal(m.forecast(...q('new',500,'body','scene'),'peer','new').delta,-1);
a.equal(m.forecast(...q('a0',500,'scene','body'),'peer','a0').local.distinct,3);
a.equal(m.forecast(...q('new',100,'scene','body'),'peer','new').supported,false);
a.equal(relation(s,x,{...y,t:y.t+1},'peer','new').reason,'scope-or-frame-gap');
a.equal(relation(s,x,{...y,objects:[scene('new')]},'peer','new').reason,'ambiguous-positive-relation');
a.equal(relation(s,x,{...y,peer:null},'peer','new').reason,'subject-unobserved-or-moving');
a.equal(relation(s,x,frame(y.t,'different','body','peer'),'peer','new').reason,'no-continuous-positive-identity');
allow=false;const [u,v]=q('bad',600,'scene','body','own');a.equal(m.remember(u,v,'bad',e('bad',9,1,610)).reason,'unattested-own-receipt');allow=true;
a.equal(m.remember(u,v,'bad',e('bad',9,1,620)).reason,'receipt-not-in-positive-window');
const reversed=create(s,(_s,e)=>e);for(let i=0;i<4;i++){const id='other'+i,t=100+40*i;reversed.remember(...q(id,t,'scene','body','own'),id,e(id,i+1,-1,t+10));}
a.equal(reversed.forecast(x,y,'peer','new').delta,-1,'learner must not hardcode scene-body=>gain');
m.close();a.equal(m.forecast(x,y,'peer','new').reason,'closed');
console.log('Private custody analogy: strict prior evidence, positive geometry, same-identity exclusion, outcome agnosticism and scope/receipt checks passed');
