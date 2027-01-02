// A learned, bounded nonurgent temporal-care choice. The host exposes two
// physically existing actions: repeat one paid operation or a brief
// elapsed-only opportunity to reassess. No physiological duration, food
// property, or future outcome is encoded. The model is a tentative rank
// with no dispatch authority; a prior single operation does not guarantee
// that the currently pending dose is sufficient.
const K=['actor','session','epoch','scene'],same=(s,x)=>x&&K.every(k=>s[k]===x[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,t=x=>Number.isFinite(x)&&x>=0,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),no=(reason,extra={})=>({reason,authority:false,index:0,...extra});
export function appraiseTemporalCare(scope,q){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||!same(scope,q)||!t(q.at)||q.nonurgent!==true||q.bodySafe!==true||q.protected!==false||!str(q.need)||!q.body||!Array.isArray(q.context)||q.context.length<1||q.context.length>16||!q.context.every(str)||q.context[0]!==q.body[q.need]||!q.base?.action||!q.alternative?.action||q.alternative.kind!=='elapsed-only'||q.base.kind!=='repeat'||!t(q.alternative.paidDuration)||q.alternative.paidDuration<=0||q.alternative.action.seconds!==q.alternative.paidDuration||q.alternative.action.type===q.base.action.type||!str(q.target)||q.base.action.targetId!==q.target||q.alternative.action.targetId!==undefined||!str(q.base.action.type)||!str(q.alternative.action.type))return no('preserve-care-or-no-valid-alternative');
 const r=q.pending,z=q.timing;
 if(!same(scope,r)||r.target!==q.target||r.motor!==q.base.action.type||!str(r.ingestionId)||!str(r.receipt)||!t(r.sampledAt)||r.sampledAt>=q.at||r.ok!==true||!t(r.paid)||r.paid<=0||z?.reason!=='before-earlier-observed-window'||z.authority!==false||z.guaranteed!==false||z.elapsed!==q.at-r.sampledAt||!z.forecast?.supported||!Array.isArray(z.forecast.instances)||!t(z.forecast.earliest)||z.forecast.earliest-z.elapsed+1e-6<q.alternative.paidDuration)return no('no-supported-pending-window');
 if(!Array.isArray(q.isolated))return no('missing-own-isolated-evidence');
 const support=q.isolated.filter(x=>same(scope,x)&&x.target!==q.target&&str(x.target)&&str(x.ingestionId)&&x.ingestionId!==r.ingestionId&&Number.isSafeInteger(x.recognitionEvent)&&t(x.sampledAt)&&t(x.recognizedAt)&&x.sampledAt<x.recognizedAt&&x.recognizedAt<q.at&&x.need===q.need&&x.eased===true&&x.adverse===false&&x.isolated===true&&t(x.paid)&&x.paid>0&&eq(x.context,q.context)&&z.forecast.instances.some(y=>y.target===x.target&&y.examples.some(e=>e.ingestion===x.ingestionId&&e.event===x.recognitionEvent)));
 if(new Set(support.map(x=>x.target)).size<2)return no('insufficient-context-matched-isolated-history',{support});
 return no('eligible-temporal-care-alternative',{index:1,choice:structuredClone(q.alternative.action),base:structuredClone(q.base.action),support:structuredClone(support),remainingObservedDelay:z.forecast.earliest-z.elapsed});
}
