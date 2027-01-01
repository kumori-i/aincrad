export const DISTRIBUTION_RULES=Object.freeze({mass:4,priorChange:.1,minDest:3,proposalP:.6});
const key=x=>JSON.stringify(x),str=x=>typeof x==='string'&&x.length>0&&x.length<128;
export function predictStateDistribution(from,past){
 if(!str(from)||!Array.isArray(past)||past.some(r=>!str(r.from)||!str(r.after)))throw Error('invalid state experience');
 const {mass,priorChange,minDest,proposalP}=DISTRIBUTION_RULES;
 const state=past.filter(r=>r.from===from),changes=rs=>rs.filter(r=>r.from!==r.after);
 const g=changes(past),s=changes(state),pg=(g.length+mass*priorChange)/(past.length+mass),ps=(s.length+mass*pg)/(state.length+mass);
 const labels=[...new Set([from,...past.flatMap(r=>[r.from,r.after])])].sort(),alts=[...labels.filter(x=>x!==from),null];
 const destinations=g.filter(r=>r.after!==from),counts=xs=>new Map(alts.map(x=>[x,xs.filter(r=>r.after===x).length]));
 const gc=counts(destinations),sc=counts(s),general=alts.map(x=>(gc.get(x)+mass/alts.length)/(destinations.length+mass)),specific=alts.map((x,i)=>(sc.get(x)+mass*general[i])/(s.length+mass));
 const states=[from,...alts],persistence=[1,...alts.map(()=>0)],base=[1-pg,...general.map(x=>pg*x)],learned=[1-ps,...specific.map(x=>ps*x)];
 const i=learned.indexOf(Math.max(...learned)),candidate=i>0&&states[i]!==null&&learned[i]>=proposalP&&(sc.get(states[i])??0)>=minDest?states[i]:null;
 return {states,persistence,base,learned,candidate,priorCount:past.length,matchedCount:state.length,matchedChanges:s.length};
}
