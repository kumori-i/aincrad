// First-person movement discrepancy; host supplies current own observations
// and own motor-command state, not external causes or a task score.
const finite=x=>Number.isFinite(x),str=x=>typeof x==='string'&&x.length>0;
const norm=(x,y)=>Math.hypot(x,y);
const valid=f=>f&&str(f.actor)&&str(f.scene)&&Number.isSafeInteger(f.epoch)&&Number.isSafeInteger(f.t)&&finite(f.position?.x)&&finite(f.position?.y)&&typeof f.awake==='boolean'&&typeof f.locomotorIntent==='boolean';
export const DISPLACEMENT_RULES=Object.freeze({strideTicks:15,minStep:.6,minIntervals:4,minNet:8,minCoherence:.9,limit:32});
export function createAgencyDisplacement(actor,epoch,scene){
 if(!str(actor)||!Number.isSafeInteger(epoch)||!str(scene))throw TypeError('Invalid individual scope');
 let last=null,run=null,records=[],closed=false,episodeId=0;
 const copy=p=>({...p});
 function end(reason){
  if(run?.event){const {event}=run;event.end=run.end;event.positions=run.intervals;event.net=norm(run.dx,run.dy);event.path=run.path;event.reason=reason;event.finalPosition=copy(run.lastPosition);records.push(structuredClone(event));if(records.length>DISPLACEMENT_RULES.limit)records.shift();}
  run=null;
 }
 function ingest(f){
  if(closed||!valid(f)||f.actor!==actor||f.epoch!==epoch||f.scene!==scene){end('scope-or-invalid');last=null;return {reason:'scope-or-invalid'};}
  if(!f.awake){end('not-awake');last=null;return {reason:'not-awake'};}
  if(!last||f.t-last.t!==DISPLACEMENT_RULES.strideTicks){end('sample-gap');last={...f,position:copy(f.position)};return {reason:'sample-gap'};}
  const old=last;last={...f,position:copy(f.position)};
  if(f.locomotorIntent||old.locomotorIntent){end('locomotor-intent');return {reason:'locomotor-intent'};}
  const dx=f.position.x-old.position.x,dy=f.position.y-old.position.y,d=norm(dx,dy);
  if(d<DISPLACEMENT_RULES.minStep){end('stable');return {reason:'stable'};}
  if(run&&norm(run.dx,run.dy)>0&&(dx*run.dx+dy*run.dy)/(d*norm(run.dx,run.dy))<.8){end('changed-direction');}
  if(!run)run={begin:old.t,end:f.t,dx:0,dy:0,path:0,intervals:0,firstPosition:copy(old.position),lastPosition:copy(f.position),event:null};
  run.dx+=dx;run.dy+=dy;run.path+=d;run.intervals++;run.end=f.t;run.lastPosition=copy(f.position);
  const net=norm(run.dx,run.dy);
  if(run.event)return {reason:'ongoing-discrepancy',episode:run.event.id};
  if(run.intervals<DISPLACEMENT_RULES.minIntervals||net<DISPLACEMENT_RULES.minNet||net/run.path<DISPLACEMENT_RULES.minCoherence)return {reason:'insufficient-persistent-displacement'};
  const event={id:++episodeId,actor,epoch,scene,begin:run.begin,observedAt:f.t,end:f.t,firstPosition:copy(run.firstPosition),detectedPosition:copy(f.position),initialNet:net,initialPath:run.path,initialIntervals:run.intervals,provenance:'own-observed-discrepancy',cause:'unknown'};
  if(records.length>=DISPLACEMENT_RULES.limit)records.shift();run.event=event;return {reason:'unexpected-displacement',event:structuredClone(event)};
 }
 return Object.freeze({ingest,inspect:()=>structuredClone([...records,...(run?.event?[{...run.event,end:run.end,positions:run.intervals,net:norm(run.dx,run.dy),path:run.path,reason:'ongoing',finalPosition:copy(run.lastPosition)}]:[])]),close(){if(!closed)end('horizon');closed=true;last=null;}});
}
