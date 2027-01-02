// Research host sensory projection for paid handling of an actually held
// physical item. No action name, payment fraction, private intent, bodily
// value or later outcome is returned to an observer. The authored 2D
// body poses make current physical interaction observable, not known.
import {discoveryActionPaidSeconds} from './source/src/discovery-actions.js';
import {lookupEcologyObject,describeEcologyObject} from './source/src/ecology.js';
import {isSleeping} from './source/src/biology.js';
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),awake=n=>n?.lifecycle==='AWAKE'&&!isSleeping(n);
// Two-dimensional body-relative positions: no model of human anatomy.
const curves=Object.freeze({sample:[[0,10,0],[.30,6,-6],[.65,3,-8],[1,10,0]],inspect_object:[[0,10,0],[.3,14,-4],[.8,14,-4],[1,10,0]],strike:[[0,10,0],[.35,20,2],[.62,5,6],[1,10,0]],pull:[[0,10,0],[.30,19,2],[.8,5,2],[1,10,0]],release:[[0,10,0],[.5,14,6],[1,20,10]]});
// Generic research-rendered coarse outline, derived from actual physical
// material extent assuming uniform density. Not an ingestion or action label.
// Scale/clamp quantize relative scene units; no edible/finished amount threshold.
const extentEnabled=process.env.EXTENT_ARM==='visible';
export const materialOutline=mass=>Number.isFinite(mass)&&mass>0?Math.max(1,Math.min(12,Math.round(Math.cbrt(mass)))):null;
const appearance=o=>o?.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')?{shape:o.appearance.shape,color:o.appearance.color,texture:o.appearance.texture}:null;
export function heldBodyPose(origin,motor,p){
 if(!point(origin)||!Object.hasOwn(curves,motor)||!Number.isFinite(p)||!(p>0&&p<1))return null;
 const knots=curves[motor];for(let i=1;i<knots.length;i++)if(p<=knots[i][0]){const [a,x,y]=knots[i-1],[b,u,v]=knots[i],k=(p-a)/(b-a);return {body:{...origin},hands:[{x:origin.x+x+k*(u-x),y:origin.y+y+k*(v-y)},{x:origin.x-8,y:origin.y+3}]};}
 return null;
}
export function sceneHeldHandling(actor,ecology){
 if(!awake(actor)||!point(actor.position))return {visibility:'unknown'};
 const action=actor.active;if(action?.kind!=='interaction'||!Object.hasOwn(curves,action.request?.type))return {visibility:'still'};
 const paid=discoveryActionPaidSeconds(actor,action);
 if(!Number.isFinite(paid)||!(paid>0&&paid===action.worked&&paid<action.seconds)||action.startScene!==actor.scene||!point(action.startPosition)||dist(action.startPosition,actor.position)>1e-8)return {visibility:'unknown'};
 const id=action.request.targetId,physical=lookupEcologyObject(ecology,id);if(!physical||physical.heldBy!==actor.id||physical.scene!==actor.scene||!actor.inventory.items.includes(id)||!['material','fish_specimen'].includes(physical.kind))return {visibility:'unknown'};
 const object=describeEcologyObject(ecology,id,{actorId:actor.id}),look=appearance(object),g=heldBodyPose(actor.position,action.request.type,paid/action.seconds);
 if(!look||!g)return {visibility:'unknown'};
 const radius=extentEnabled?materialOutline(physical.massGrams):null;
 return {visibility:'handling',geometry:g,item:{id,appearance:look,position:{...g.hands[0]},...(radius===null?{}:{outlineRadius:radius})}};
}
export function projectHeldHandling(viewer,actor,pose,range,canSee,{self=false,mask=false}={}){
 if(!awake(viewer)||!awake(actor)||(!self&&viewer===actor)||viewer.scene!==actor.scene||!point(viewer.position)||!point(actor.position)||!Number.isFinite(range)||range<=0||typeof canSee!=='function')return {visibility:'unknown'};
 const visible=p=>point(p)&&dist(viewer.position,p)<=range&&canSee(p);
 if(!self&&!visible(actor.position))return {visibility:'unknown'};
 if(mask||pose?.visibility==='still')return {visibility:'still'};
 const g=pose?.geometry,item=pose?.item;
 if(pose?.visibility!=='handling'||!g||!point(g.body)||dist(g.body,actor.position)>1e-8||!Array.isArray(g.hands)||g.hands.length!==2||g.hands.some(h=>!point(h)||dist(h,g.body)>24)||!item||typeof item.id!=='string'||!appearance(item)||!point(item.position)||dist(item.position,g.hands[0])>1e-8)return {visibility:'unknown'};
 if(!self&&![g.body,...g.hands,item.position].every(visible))return {visibility:'unknown'};
 const radius=item.outlineRadius,outline=Number.isInteger(radius)&&radius>=1&&radius<=12&&[{x:item.position.x-radius,y:item.position.y},{x:item.position.x+radius,y:item.position.y},{x:item.position.x,y:item.position.y-radius},{x:item.position.x,y:item.position.y+radius}].every(visible);
 return {visibility:'handling',geometry:structuredClone(g),item:{id:item.id,appearance:appearance(item),position:{...item.position},...(outline?{outlineRadius:radius}:{})}};
}
