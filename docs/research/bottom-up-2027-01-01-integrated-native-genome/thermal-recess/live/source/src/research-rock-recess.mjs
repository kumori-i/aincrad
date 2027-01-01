// Research host affordance; not a genome module or saved/default world change.
// A simulated low stone roof adjoining a naturally generated rock is new
// physical geometry. Its buffered climate follows the existing cave model.
// Visual presentation exposes only the observed opening shape and location.
const finite=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const P=Object.freeze({tile:80,roofRadius:42,maxOffset:145,minOffset:48,actorRadius:10,searchPadding:190});
const point=(x,y)=>({x,y}),snap=v=>Math.round(v/P.tile)*P.tile;
export const RESEARCH_RECESS_RULES=P;
export function createResearchRockRecesses(geometry,{caveTemperature=18}={}){
 if(!geometry?.structures||typeof geometry.structures.objectsInRect!=='function'||typeof geometry.classify!=='function'||typeof geometry.lineOfSight!=='function'||!Number.isFinite(caveTemperature)||caveTemperature<14||caveTemperature>26)throw TypeError('recess host geometry required');
 const cache=new Map(),dirs=[[1,0],[0,1],[-1,0],[0,-1]];
 const permitted=o=>o.kind==='rock'&&[0,3].includes(o.variant)&&finite(o)&&Number.isFinite(o.scale)&&o.scale>0;
 const hash=s=>[...s].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
 function form(rock){
  if(!permitted(rock)||typeof rock.id!=='string')return null;
  if(cache.has(rock.id))return cache.get(rock.id);
  const orientation=hash(rock.id)%4;let roof=null;
  for(let i=0;i<4;i++){
   const [dx,dy]=dirs[(orientation+i)%4],c=point(snap(rock.x+100*dx),snap(rock.y+100*dy)),d=distance(c,rock);
   if(d<Math.max(P.minOffset,rock.scale*rock.radius+P.actorRadius+12)||d>P.maxOffset)continue;
   // A roof is generated only over existing accessible dry ground. Never
   // provide this collision/terrain check or its result as a learner label.
   const b=geometry.bounds;if(c.x-P.roofRadius<b.minX||c.x+P.roofRadius>b.maxX||c.y-P.roofRadius<b.minY||c.y+P.roofRadius>b.maxY)continue;
   if(geometry.classify(c.x,c.y,P.actorRadius,'walk').reason!=='dry-ground')continue;
   const rims=dirs.map(([x,y])=>point(c.x+x*P.roofRadius,c.y+y*P.roofRadius));
   if(rims.filter(z=>geometry.classify(z.x,z.y,P.actorRadius,'walk').reason==='dry-ground'&&geometry.lineOfSight(z,c)).length<2)continue;
   roof=Object.freeze({id:'recess:'+rock.id,center:Object.freeze(c),radius:P.roofRadius});break;
  }
  cache.set(rock.id,roof);return roof;
 }
 function near(p,r){
  if(!finite(p)||!Number.isFinite(r)||r<0||r>5000)throw TypeError('finite local recess region required');
  const pad=r+P.searchPadding,rocks=geometry.structures.objectsInRect({left:p.x-pad,top:p.y-pad,right:p.x+pad,bottom:p.y+pad});
  return rocks.map(form).filter(z=>z&&distance(z.center,p)<=r).sort((a,b)=>a.id.localeCompare(b.id));
 }
 function covers(p,r=P.actorRadius){
  if(!finite(p)||!Number.isFinite(r)||r<0||r>P.roofRadius)throw TypeError('finite local body footprint required');
  return near(p,P.roofRadius).find(z=>distance(p,z.center)+r<=z.radius)??null;
 }
 function observe(p,r=400){
  // A projected cue is not "shelter", warmth, safe passage, or a resource
  // claim. No future result, climate field, inherited map or remote query.
  return near(p,r).filter(z=>geometry.lineOfSight(p,z.center)).map(z=>({id:z.id,position:{...z.center},appearance:{shape:'low arch',texture:'rough stone',color:'gray'},motion:'still'}));
 }
 function climate(base,actor){
  if(!base||!actor||actor.scene!=='valley'||!finite(actor.position)||!covers(actor.position))return base;
  return {...base,airTemperature:caveTemperature,temperature:caveTemperature,feltTemperature:caveTemperature,wind:0,sheltered:true,shade:true,raining:false,rain:false,rainfall:0};
 }
 return Object.freeze({near,covers,observe,climate});
}
