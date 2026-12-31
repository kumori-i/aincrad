export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const cue=o=>o?.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
export function observedChange(a,b,ownSourceIds=[],reach=80){
 if(!a?.awake||!b?.awake||!a.peer||!b.peer)return {reason:'no-visible-peer'};
 if(a.actor!==b.actor||a.epoch!==b.epoch||a.scene!==b.scene||b.t-a.t!==15||a.peer.id!==b.peer.id)return {reason:'scope-or-gap'};
 if(distance(a.position,b.position)>8)return {reason:'observer-moving'};
 const drops=[];
 for(const x of a.objects){const y=b.objects.find(z=>z.id===x.id);
  if(!y||x.scene!==a.scene||y.scene!==b.scene||!Number.isFinite(x.count)||!Number.isFinite(y.count)||x.count-y.count!==1||x.motion!=='still'||y.motion!=='still'||!cue(x)||cue(x)!==cue(y)||distance(x.position,y.position)>1e-9||distance(a.peer.position,x.position)>reach||distance(b.peer.position,y.position)>reach)continue;drops.push({x,y});
 }
 if(!drops.length)return {reason:'no-observed-drop'};if(drops.length!==1)return {reason:'multiple-possible-changes'};
 const {x,y}=drops[0];if(ownSourceIds.includes(x.id))return {reason:'own-contact'};
 const near=b.objects.filter(z=>!a.objects.some(q=>q.id===z.id)&&distance(z.position,y.position)<=reach);
 return {reason:'visible-change-near-peer',observer:b.actor,peer:b.peer.id,epoch:b.epoch,scene:b.scene,t:b.t,at:b.at,source:x.id,appearance:cue(x),anchor:y.position,newVisible:near.map(z=>({id:z.id,appearance:cue(z),position:z.position})),provenance:'observed-not-experienced',uncertain:true};
}
export function bodyAllows(body,lifecycle){
 return lifecycle==='AWAKE'&&body&& !['urgent','unconscious','recovering','distressed'].includes(body.overall)&&!['dry mouth','thirsty','parched','desperate thirst'].includes(body.thirst)&&!['ravenous','faint with hunger'].includes(body.hunger)&&!['winded','exhausted'].includes(body.stamina)&&!['weary','exhausted'].includes(body.fatigue)&&!['sleepy','struggling to stay awake','groggy'].includes(body.sleepiness)&&body.sleep==='awake'&&body.energy!=='depleted'&&body.pain!=='severe'&&!['overheated','shivering'].includes(body.thermal)&&!body.thermal?.startsWith('dangerously');
}
