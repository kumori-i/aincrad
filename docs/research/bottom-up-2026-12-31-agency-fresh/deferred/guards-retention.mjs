import a from 'node:assert/strict';import {createInquiryRetention as make} from './inquiry-retention.mjs';
const s={actor:'a',session:'s',epoch:0,scene:'v'},m=make(s,(_,r)=>r,(_,r)=>r),e=(id,t,patch={})=>({...s,id,observedAt:t,provenance:'own-observed-discrepancy',...patch});
a(m.notice(e(1,100)));a.equal(m.pending(100).length,0);a.equal(m.pending(701)[0].observedAt,100);a.equal(m.pending(3700).length,1);a.equal(m.pending(3701).length,0);
a(m.notice(e(2,3800)));a.equal(m.notice(e(2,3800)),false);a.equal(m.tested({...s,t:3801,domain:'locomotion',paid:false}),false);a.equal(m.pending(3802).length,1);a(m.tested({...s,t:3803,domain:'locomotion',paid:true}));a.equal(m.pending(3804).length,0);
a(m.notice(e(3,3900)));a(m.consume(3,3901));a.equal(m.pending(3902).length,0);
for(const patch of [{actor:'b'},{session:'t'},{epoch:1},{scene:'w'},{provenance:'peer-outcome'}])a.equal(m.notice(e(4,4000,patch)),false);
for(let i=0;i<20;i++)a(m.notice(e(10+i,4000+i)));a.equal(m.pending(5000).length,16);a.equal(m.stats().evicted,4);m.close();a.equal(m.pending(5000).length,0);
console.log('Own scope, real timestamp retention, expiry, paid trial resolution, one-use and capacity guards passed');
