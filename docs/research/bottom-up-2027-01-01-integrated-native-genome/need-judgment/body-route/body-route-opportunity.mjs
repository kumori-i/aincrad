// Learn which already visible opportunity may be worth approaching,
// from the individual's prior acquired/sampled physical consequences.
// Only existing discretionary routes may be proposed; no locomotion or
// body care authority, no food label, reward, new destination or recipe.
import {bodyAllows,cue,distance} from './peer-cue.mjs';
import {appraiseBodyPaths,relevantNeeds} from './body-relevance.mjs';
const scopeKeys=['actor','session','epoch','scene'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),st=(s,r)=>r&&scopeKeys.every(k=>r[k]===s[k]);
const no=reason=>({reason,authority:false});
function sourceOnNativeRoute(entry,c){
 const {view:v,at}=entry,o=c?.origin;
 if(c?.action?.type!=='move'||!o||o.scene!==v.scene||!Number.isFinite(o.observedAt)||o.observedAt>at||!Number.isFinite(c.action.target?.x)||!Number.isFinite(c.action.target?.y))return null;
 const xs=v.objects.filter(x=>x.id===o.objectId),x=xs[0];
 if(xs.length!==1||x.scene!==v.scene||!same(x.position,o.position)||x.motion!=='still'||!(x.count>0)||!cue(x)||v.inventory.includes(x.id))return null;
 const left=distance(v.position,x.position),progress=left-distance(c.action.target,x.position);
 if(left<=80||progress<=20)return null;
 return {x,left,progress};
}
export function bodyRouteOpportunity(scope,entry,memory,bodyRecords,previous){
 const {view:v,trace:tr,body,lifecycle,at,t}=entry??{};
 if(!scope||!v||scope.actor!==v.actor||scope.epoch!==v.epoch||scope.scene!==v.scene||!Number.isSafeInteger(t)||!Number.isFinite(at)||!bodyAllows(body,lifecycle)||entry.actualMatch!==true||entry.need!=='understanding'||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2||!Array.isArray(bodyRecords)||!Array.isArray(previous))return no('priority-or-scope');
 if(!relevantNeeds(body).length)return no('no-present-need');
 const base=tr.choices[0],b=sourceOnNativeRoute(entry,base);
 if(!b||!Number.isFinite(base.score))return no('incumbent-not-current-object-route');
 const earlier=bodyRecords.filter(r=>st(scope,r)&&r.recognizedAt<at);
 const assessment=x=>{
  const rs=earlier.filter(r=>r.sourceCue===cue(x)&&r.sourceTarget!==x.id),motors=[...new Set(rs.map(r=>r.firstMotor))];
  if(rs.some(r=>r.pain!=='none'||r.effect==='discomfort'))return [];
  return motors.flatMap(m=>{const p=appraiseBodyPaths(memory.expect({...scope,sourceTarget:x.id,sourceCue:cue(x),firstMotor:m,at}),body);return p.eligible?[{firstMotor:m,...p}]:[];});
 };
 // Existing positive personal technique or a learned useful cue for the
 // incumbent remains primary, even if a new source might be interesting.
 if(earlier.some(r=>r.sourceTarget===b.x.id&&r.effect==='sustained'&&r.pain==='none')||assessment(b.x).length)return no('preserve-known-incumbent');
 const options=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||!(gap>0&&gap<1.5))continue;
  const z=sourceOnNativeRoute(entry,c);
  if(!z||z.x.id===b.x.id||previous.some(d=>d.actor===scope.actor&&d.epoch===scope.epoch&&d.t<t&&d.action?.targetId===z.x.id&&['pull','grasp','strike','catch','sample'].includes(d.action.type)))continue;
  if(earlier.some(r=>r.sourceTarget===z.x.id))continue;
  const paths=assessment(z.x);if(!paths.length)continue;
  options.push({index:i,gap,choice:structuredClone(c),target:z.x.id,cue:cue(z.x),left:z.left,progress:z.progress,paths});
 }
 options.sort((a,b)=>a.gap-b.gap||a.index-b.index);
 return options.length?{reason:'eligible',authority:false,base:structuredClone(base),...options[0]}:no('no-native-known-body-opportunity');
}
