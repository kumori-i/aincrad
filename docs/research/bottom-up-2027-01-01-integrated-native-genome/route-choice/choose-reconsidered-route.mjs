// Prospective route choice requires the agent's own admitted route and paid
// completion. Earlier endpoint recurrence alone is not evidence of a blocked
// segment. Never infer an unseen route or overwrite the underlying purpose.
const pt=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),eq=(a,b)=>pt(a)&&pt(b)&&a.x===b.x&&a.y===b.y;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),keys=['actor','session','epoch','scene'];
const scoped=(a,b)=>a&&b&&keys.every(k=>a[k]===b[k]);
const properPath=p=>Array.isArray(p)&&p.length>1&&p.length<=31&&p.every(pt);
const prefix=(a,b)=>{let i=0;while(i<a.length&&i<b.length&&eq(a[i],b[i]))i++;return i};
const no=reason=>({reason,index:null});
export function chooseReconsideredRoute({query,signal,purpose,point,options,receipts,body,lifecycle,maxLength}={}){
 if(!query||!signal||signal.reason!=='reconsider-route-purpose'||signal.authority!==false||signal.evidence?.length!==2||
    !purpose||!['capacity-approach','learned-procedure'].includes(purpose.kind)||!purpose.sourceId||!purpose.techniqueId||
    !pt(point)||!pt(query.position)||!pt(query.target)||!Number.isFinite(query.at)||!(maxLength>0)||!Array.isArray(receipts)||
    !Array.isArray(options)||options.length<2||options.length>24)return no('invalid-or-no-options');
 if(lifecycle!=='AWAKE'||!body||!['settled','uncomfortable'].includes(body.overall)||!['steady','waning','low'].includes(body.energy)||
   !['content','hungry'].includes(body.hunger)||!['quenched','dry mouth','thirsty'].includes(body.thirst)||body.thermal!=='comfortable'||
   !['fresh','tired'].includes(body.fatigue)||!['alert','drowsy'].includes(body.sleepiness)||body.sleep!=='awake'||
   ['winded','exhausted'].includes(body.stamina)||body.pain==='severe')return no('body-care-priority');
 const base=options[0];
 const valid=c=>c?.action?.type==='move'&&c.action.duration===undefined&&pt(c.action.target)&&properPath(c.path)&&eq(c.path.at(-1),c.action.target)&&Number.isFinite(c.length)&&c.length>0&&c.length<maxLength;
 if(!valid(base)||!eq(base.action.target,query.target))return no('invalid-baseline');
 const prior=signal.evidence.map(e=>receipts.find(r=>r.event===e.event&&scoped(query,r)&&same(r.purpose,purpose)&&eq(r.point,point)&&eq(r.target,query.target)&&
   r.endedAt===e.endedAt&&r.paid===e.paid&&r.endedAt<query.at&&query.at-r.endedAt<=60&&r.code==='ACTION_TIMEOUT'&&r.paid>=8&&properPath(r.path)&&
   Number.isInteger(r.index)&&r.index>=1&&r.index<r.path.length&&eq(r.path.at(-1),r.target)));
 if(prior.some(x=>!x)||prior[0].event===prior[1].event||prior[0].endedAt>=prior[1].endedAt)return no('missing-earlier-owned-path');
 const i=prior[0].index;
 if(i!==prior[1].index||prefix(prior[0].path,prior[1].path)<=i||prefix(prior[0].path,base.path)<=i)return no('failed-prefix-not-repeated');
 const from=base.path[i-1],to=base.path[i];
 const avoiding=c=>valid(c)&&!eq(c.action.target,base.action.target)&&prefix(c.path,base.path)<=i&&
    !c.path.some((p,k)=>k>0&&eq(c.path[k-1],from)&&eq(p,to));
 const j=options.findIndex((c,k)=>k>0&&avoiding(c));
 if(j<1)return no('no-distinct-lawful-prefix');
 return {reason:'eligible',index:j,evidence:prior.map(r=>({event:r.event,endedAt:r.endedAt,index:r.index,path:r.path})),failedSegment:{from,to},commonPrefix:prefix(options[j].path,base.path)};
}
