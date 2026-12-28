import {discoveryActionPaidSeconds} from './source/src/discovery-actions.js';
import {lookupEcologyObject} from './source/src/ecology.js';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
import {actorLineOfSight} from './source/src/perception.js';
import {isSleeping} from './source/src/biology.js';
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const awake=n=>n?.lifecycle==='AWAKE'&&!isSleeping(n);
const interpolate=(p,knots)=>{for(let i=1;i<knots.length;i++)if(p<=knots[i][0]){const [a,x]=knots[i-1],[b,y]=knots[i];return x+(p-a)/(b-a)*(y-x)}return knots.at(-1)[1];};
const curves=Object.freeze({pull:[[0,3],[.25,22],[.7,7],[1,3]],strike:[[0,3],[.35,-12],[.52,22],[1,3]],grasp:[[0,3],[.35,18],[.85,18],[1,3]]});
export function bodyShape(origin,target,p,primitive){
 if(!point(origin)||!point(target)||!Number.isFinite(p)||p<=0||p>=1||!Object.hasOwn(curves,primitive))return null;
 const d=dist(origin,target);if(!(d>1e-6&&d<=DISCOVERY_RULES.reach+1e-8))return null;
 const x=(target.x-origin.x)/d,y=(target.y-origin.y)/d,extend=interpolate(p,curves[primitive]);
 return {body:{...origin},hands:[{x:origin.x+x*extend-y*4,y:origin.y+y*extend+x*4},{x:origin.x+x*extend+y*4,y:origin.y+y*extend-x*4}]};
}
export function sceneMotor(n,ecology){
 if(!awake(n)||!point(n.position))return {visibility:'unknown'};
 const a=n.active;if(a?.kind!=='interaction'||!Object.hasOwn(curves,a.request?.type))return {visibility:'still'};
 const paid=discoveryActionPaidSeconds(n,a);
 if(!Number.isFinite(paid)||paid<=0||paid!==a.worked||!Number.isFinite(a.seconds)||paid>=a.seconds||a.startScene!==n.scene||!point(a.startPosition)||dist(a.startPosition,n.position)>1e-8)return {visibility:'unknown'};
 const physical=lookupEcologyObject(ecology,a.request.targetId);
 if(!physical||physical.heldBy||physical.scene!==n.scene||!point(physical.position)||!actorLineOfSight(n,n.position,physical.position))return {visibility:'unknown'};
 const g=bodyShape(n.position,physical.position,paid/a.seconds,a.request.type);
 return g?{visibility:'pose',geometry:g,contactPoint:{...physical.position}}:{visibility:'unknown'};
}
export function projectMotor(viewer,actor,scene,range,canSee,{mask=false,self=false}={}){
 if(!awake(viewer)||!awake(actor)||viewer.scene!==actor.scene||!point(viewer.position)||!point(actor.position)||!Number.isFinite(range)||range<=0||(!self&&viewer===actor))return {visibility:'unknown'};
 const visible=p=>point(p)&&dist(viewer.position,p)<=range&&canSee(p);
 if(!self&&!visible(actor.position))return {visibility:'unknown'};
 if(mask)return {visibility:'still'};
 if(scene?.visibility==='still')return {visibility:'still'};
 const g=scene?.geometry;
 if(scene?.visibility!=='pose'||!g||!point(g.body)||!Array.isArray(g.hands)||g.hands.length!==2||!g.hands.every(point)||dist(g.body,actor.position)>1e-8||!point(scene.contactPoint))return {visibility:'unknown'};
 if(!self&&![g.body,...g.hands,scene.contactPoint].every(visible))return {visibility:'unknown'};
 if(!self&&g.hands.some(h=>dist(h,g.body)>23))return {visibility:'unknown'};
 return {visibility:'pose',geometry:structuredClone(g)};
}
