// Direction-free numerical sensory projection. No returned motor class or phase.
const finite=Number.isFinite,point=p=>p&&finite(p.x)&&finite(p.y);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function localContactPose(center,contact,radialOffset,halfSpan=4){
 if(!point(center)||!point(contact)||dist(center,contact)>1e-6||!finite(radialOffset)||!finite(halfSpan)||halfSpan<=0)return null;
 const radius=Math.hypot(radialOffset,halfSpan);
 if(radius>24||radius<halfSpan)return null;
 return {body:{...center},radius};
}
export function observeLocalContact(viewer,actor,pose,range,canSee,{mask=false,self=false}={}){
 const unknown={visibility:'unknown'};
 if(mask||!viewer?.awake||!actor?.awake||viewer.scene!==actor.scene||(!self&&viewer.id===actor.id)||!point(viewer.position)||!point(actor.position)||!point(pose?.body)||dist(pose.body,actor.position)>1e-8||!finite(pose.radius)||pose.radius<=0||pose.radius>24||!finite(range)||range<=0||typeof canSee!=='function')return unknown;
 const r=pose.radius,p=pose.body,visible=q=>dist(viewer.position,q)<=range&&canSee(q);
 if(!self&&![p,{x:p.x+r,y:p.y},{x:p.x-r,y:p.y},{x:p.x,y:p.y+r},{x:p.x,y:p.y-r}].every(visible))return unknown;
 return {visibility:'radius',value:r};
}
