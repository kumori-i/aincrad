import a from 'node:assert/strict';import {createSocialContingencyMemory,SOCIAL_CONTINGENCY_RULES as R} from './social-contingency-memory.mjs';
const s={actor:'A',session:'s',epoch:0,scene:'v'},still={visibility:'still'},motorPose={visibility:'pose',geometry:{hands:[{},{}]}},pose={origin:{dx:10,dy:0},tip:{dx:10,dy:-24},progress:.5};
const f=(t,own='quiet',peer='quiet',o={})=>({...s,t,at:t/60,awake:true,peer:'B',gesture:{at:t/60,visibility:peer==='unknown'?'unknown':peer==='pose'?'pose':'absent',peer:peer==='unknown'?null:{dx:50,dy:0},pose:peer==='pose'?pose:null,self:{actionActive:own==='quiet'?0:1,freeHandActive:own==='neutral'?1:0,freeHandPose:own==='neutral'?pose:null}},ownMotor:own==='contact'?motorPose:still,peerMotor:peer==='unknown'?{visibility:'unknown'}:still,...o});
const model=()=>createSocialContingencyMemory(s),feed=(m,t,own='quiet',peer='quiet',o={})=>m.observe(f(t,own,peer,o)),warm=m=>{for(let t=15;t<=60;t+=15)feed(m,t);};
let checks=0;function check(v,w){a.deepEqual(v,w);checks++;}
let m=model();warm(m);let e=feed(m,75,'neutral');check(e[0].reason,'anchor');check(e[0].anchor.kind,'neutral-pose');check(e[0].anchor.supported,false);check(e[0].authority,false);check(m.inspect().length,0);e=feed(m,90,'neutral','pose');check(e[0].reason,'resolved');check(e[0].record.onset,true);check(e[0].record.conditional.n,0);check(m.inspect().length,1);
m=model();warm(m);e=feed(m,75,'contact');check(e[0].anchor.kind,'contact-pose');e=feed(m,90,'contact','unknown');check(e[0].reason,'unknown-peer');check(m.inspect().length,0);
m=model();warm(m);feed(m,75,'neutral');e=feed(m,105,'neutral');check(e[0].reason,'gap-or-peer');check(m.inspect().length,0);
m=model();warm(m);feed(m,75,'contact');e=feed(m,90,'contact','pose',{actor:'B'});check(e[0].reason,'scope-or-clock');check(m.stats().pending.t,75);e=feed(m,90,'contact','pose');check(e[0].reason,'resolved');
m=model();warm(m);feed(m,75,'neutral');e=feed(m,75,'neutral','pose');check(e[0].reason,'nonmonotone');check(m.stats().pending.t,75);
m=model();warm(m);feed(m,75,'neutral');feed(m,90,'quiet');e=feed(m,105,'contact','pose');check(e[0].reason,'new-own-work');check(m.inspect().length,0);
m=model();warm(m);feed(m,75,'neutral');e=feed(m,90,'neutral','pose',{awake:false});check(e[0].reason,'scope-or-unawake');check(m.inspect().length,0);
m=model();for(let t=15;t<=420;t+=15)feed(m,t);check(m.inspect().length,1);check(m.inspect()[0].kind,'quiet');check(m.inspect()[0].t,240);check(m.inspect()[0].endTick,420);check(m.inspect()[0].onset,false);
m=model();for(let t=15;t<=240;t+=15)feed(m,t);e=feed(m,255,'neutral','pose');check(e[0].reason,'new-own-work');check(m.inspect().length,0);
m=model();warm(m);e=feed(m,75,'neutral','quiet',{gesture:{...f(75,'neutral').gesture,at:0}});check(e[0].reason,'malformed');check(m.inspect().length,0);
m=model();warm(m);feed(m,75,'neutral');let z=m.close();check(z.reason,'scope-ended');check(m.inspect().length,0);check(feed(m,90,'neutral','pose')[0].reason,'scope-or-clock');
// Interleaved nonoverlapping neutral and quiet episodes. Future samples
// cannot enter the forecast, and the same visible-distance baseline varies.
m=model();for(let t=15;t<=1800;t+=15){const offset=(t-75+4800)%480;let own=offset===0||offset===15?'neutral':'quiet',peer=offset===15?'pose':'quiet';feed(m,t,own,peer);}
const rs=m.inspect();const supported=rs.filter(x=>x.supported);a.ok(rs.some(x=>x.kind==='quiet'&&!x.onset));a.ok(rs.some(x=>x.kind==='neutral-pose'&&x.onset));a.ok(supported.length>0);checks+=3;
for(const r of rs){const prior=rs.filter(x=>x.endTick<r.t&&x.band===r.band),c=prior.filter(x=>x.kind===r.kind);check(r.conditional.n,c.length);check(r.prior.n,prior.length);if(r.supported) a.ok(r.conditional.n>=R.minSupport&&r.prior.n-r.conditional.n>=R.minSupport);}
console.log(checks+' private social-contingency safeguards passed; '+supported.length+' prospective supported synthetic episodes');
