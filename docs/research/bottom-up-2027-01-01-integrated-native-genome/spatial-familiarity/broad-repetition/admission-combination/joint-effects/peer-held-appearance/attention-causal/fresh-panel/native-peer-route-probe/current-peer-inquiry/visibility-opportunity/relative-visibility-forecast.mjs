// Observer-only physical extrapolation of a currently visible entity's
// relative motion. It predicts possible loss of sensory range, never a
// hidden entity position, semantic role, future route, or action authority.
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,point=x=>x&&Number.isFinite(x.x)&&Number.isFinite(x.y),valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch),same=(s,x)=>valid(s)&&x&&K.every(k=>s[k]===x[k]),norm=p=>Math.hypot(p.x,p.y);
const no=reason=>({reason,authority:false});
export const RELATIVE_VISIBILITY_RULES=Object.freeze({minimumFrames:3,maximumFrames:4,velocityAgreementCosine:.8,speedRatioMaximum:2,minimumRelativeSpeed:1e-6});
const R=RELATIVE_VISIBILITY_RULES,rel=f=>({x:f.entityPosition.x-f.observerPosition.x,y:f.entityPosition.y-f.observerPosition.y}),dot=(a,b)=>a.x*b.x+a.y*b.y;
export function forecastRelativeVisibility(scope,frames,options){
 if(!valid(scope)||!Array.isArray(frames)||frames.length<R.minimumFrames||frames.length>R.maximumFrames||!Number.isFinite(options?.radius)||options.radius<=0||!Number.isFinite(options.maxGapSeconds)||options.maxGapSeconds<=0||!Number.isFinite(options.horizonSeconds)||options.horizonSeconds<=0)return no('invalid-scope-or-window');
 const entity=frames[0]?.entity;
 if(!str(entity)||!frames.every(f=>same(scope,f)&&f.visible===true&&f.entity===entity&&stamp(f.t)&&Number.isFinite(f.at)&&point(f.entityPosition)&&point(f.observerPosition)&&norm(rel(f))<=options.radius+1e-8))return no('unknown-or-foreign-frame');
 const velocities=[];
 for(let i=1;i<frames.length;i++){const a=frames[i-1],b=frames[i],dt=b.at-a.at;if(b.t<=a.t||!(dt>0&&dt<=options.maxGapSeconds+1e-8))return no('uncertain-continuity');const u=rel(a),v=rel(b);velocities.push({x:(v.x-u.x)/dt,y:(v.y-u.y)/dt});}
 const speed=velocities.map(norm),max=Math.max(...speed),min=Math.min(...speed);
 if(max<=R.minimumRelativeSpeed)return {reason:'stable-relative-position',authority:false,entity,predictedRangeLoss:false,exitSeconds:null,horizon:options.horizonSeconds};
 if(min<=R.minimumRelativeSpeed||max/min>R.speedRatioMaximum||velocities.some((v,i)=>i&&dot(v,velocities[i-1])/(speed[i]*speed[i-1])<R.velocityAgreementCosine))return no('relative-motion-not-consistent');
 const t0=frames[0],last=frames.at(-1),u0=rel(t0),u=rel(last),dt=last.at-t0.at,v={x:(u.x-u0.x)/dt,y:(u.y-u0.y)/dt},vv=dot(v,v);
 if(vv<=R.minimumRelativeSpeed**2)return no('relative-motion-cancelled');
 // Solve |u + v t| = radius. Do not output a projected position;
 // absence, occlusion or another change of motion invalidates this model.
 const uv=dot(u,v),c=dot(u,u)-options.radius**2,discriminant=uv*uv-vv*c;
 if(discriminant<0)return no('no-real-range-boundary');
 const exitSeconds=(-uv+Math.sqrt(Math.max(0,discriminant)))/vv;
 if(!Number.isFinite(exitSeconds)||exitSeconds<0)return no('invalid-boundary');
 return {reason:'tentative-linear-range-boundary',authority:false,entity,predictedRangeLoss:exitSeconds<=options.horizonSeconds,exitSeconds,horizon:options.horizonSeconds};
}
