// Research-only, ephemeral, fresh-life body port. No default activation and
// no legacy save conversion. Keep bounded unresolved evidence separate from
// closed physical residues, without changing exact physical processing.
import { BIOLOGY_RULES as R, BIOLOGY_PROFILES } from './biology-config.js';
import { classifyDigestiveEvidence } from './research-digestive-closure.js';

export const RESEARCH_RESIDUE_LIMIT = 128;
export const RESEARCH_RESIDUE_VERSION = 1;
export function createResearchDigestiveRuntime(){
const slots = new WeakMap(), enabledActors=new WeakMap();
const has = (o,k) => o && Object.hasOwn(o,k);
const mark = f => has(f,'researchDigestiveResidueVersion') || has(f,'researchDigestiveResidues');
const fscope = (a,f) => ({ actor:a,epoch:a.epoch,memory:a.memory,discovery:a.discovery,physiology:f });
const intact = s => s.actor.physiology===s.physiology && s.actor.epoch===s.epoch && s.actor.memory===s.memory && s.actor.discovery===s.discovery;
const bad = reason => {throw new Error('RESEARCH_DIGESTION_'+reason);};
const finite = x => Number.isFinite(x)&&x>=0;
const sameRefs=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
const sameRow=(x,snapshot)=>!!snapshot&&Object.keys(x).length===Object.keys(snapshot).length&&Object.keys(snapshot).every(k=>x[k]===snapshot[k]);

function researchDigestiveSaveMarker(f){return !!mark(f);}
function enableResearchDigestiveResidues(actor){
 const f=actor?.physiology;
 if(!f||actor.mode!=='discovery'||actor.elapsed!==0||actor.epoch!==0||
    !actor.memory||!actor.discovery||f.profile!=='human'||f.version!==R.version||f.nextId!==1||
    !Array.isArray(f.stomach)||f.stomach.length||!Array.isArray(f.feedback)||f.feedback.length||
    mark(f)||slots.has(f)||enabledActors.has(actor))throw new Error('RESEARCH_DIGESTION_REQUIRES_FRESH_LIFE');
 const slot={...fscope(actor,f),active:false,residues:[],expectedPending:[],expectedResidues:[],order:new WeakMap(),snapshots:new WeakMap(),next:1};
 slots.set(f,slot);enabledActors.set(actor,slot);
 return true;
}
function assertResearchDigestiveActor(actor){
 const s=enabledActors.get(actor);
 if(s&&!intact(s))bad('STALE_SCOPE');
 if(actor?.physiology&&slots.has(actor.physiology)&&slots.get(actor.physiology).actor!==actor)bad('BODY_ALIAS');
 return !!s;
}
function slotFor(f){
 if(!f)return null;
 const slot=slots.get(f);
 if(!slot){if(mark(f))bad('UNAUTHENTICATED_FORMAT');return null;}
 if(!intact(slot))bad('STALE_SCOPE');
 if(slot.active){
   if(f.researchDigestiveResidueVersion!==RESEARCH_RESIDUE_VERSION||f.researchDigestiveResidues!==slot.residues)bad('BAD_MARKER');
 }else if(mark(f))bad('UNEXPECTED_MARKER');
 return slot;
}
function rowsFor(f,s,checkSnapshots=false){
 if(!Array.isArray(f.stomach)||f.stomach.length>R.maxDigestiveInputs||s.residues.length>RESEARCH_RESIDUE_LIMIT)bad('BOUNDS');
 if(!sameRefs(f.stomach,s.expectedPending)||!sameRefs(s.residues,s.expectedResidues))bad('ROW_SET_CHANGED');
 const rows=[...f.stomach,...s.residues],ids=new Set(),ordinals=new Set();
 for(const x of rows){
   const ordinal=s.order.get(x);
   if(!x||typeof x.id!=='string'||!Number.isSafeInteger(ordinal)||ordinal<1||ids.has(x.id)||ordinals.has(ordinal)||
       !finite(x.remainingMassGrams))bad('ROW_IDENTITY');
   ids.add(x.id);ordinals.add(ordinal);
   if(checkSnapshots&&!sameRow(x,s.snapshots.get(x)))bad('ROW_MUTATED');
 }
 const p=BIOLOGY_PROFILES[f.profile];
 if(!p||rows.reduce((n,r)=>n+r.remainingMassGrams,0)>p.stomachCapacityGrams+1e-8)bad('MASS');
 if(s.active){
   for(const x of s.residues)if(!classifyDigestiveEvidence(x,p).closed)bad('RESIDUE_UNRESOLVED');
   rows.sort((a,b)=>s.order.get(a)-s.order.get(b));
 }else{
   if(s.residues.length||rows.some((r,i)=>i>0&&s.order.get(rows[i-1])>=s.order.get(r)))bad('ORDER');
 }
 return s.active?rows:f.stomach;
}
function physicalDigestiveRows(f){
 const s=slotFor(f);return s?rowsFor(f,s):f?.stomach||[];
}
function researchDigestiveIntegrityError(f){
 try{const s=slotFor(f);if(s)rowsFor(f,s,true);return null;}catch(e){return String(e.message||e);}
}
function projectedSplit(f,s,physical){
 const p=BIOLOGY_PROFILES[f.profile],pending=[],residues=[],old=new Set(s.residues);let remainingOld=old.size;
 for(const x of physical){
   if(old.has(x)){if(!classifyDigestiveEvidence(x,p).closed)bad('RESIDUE_UNRESOLVED');residues.push(x);remainingOld--;}
   else if(residues.length<RESEARCH_RESIDUE_LIMIT&&classifyDigestiveEvidence(x,p).closed){
     // Reserve room for any old residents later in the physical sequence.
     if(residues.length+remainingOld<RESEARCH_RESIDUE_LIMIT)residues.push(x);
     else pending.push(x);
   }else pending.push(x);
 }
 if(pending.length>R.maxDigestiveInputs||residues.length>RESEARCH_RESIDUE_LIMIT)bad('PARTITION_BOUNDS');
 return {pending,residues};
}
function researchDigestiveAdmission(actor,mass){
 assertResearchDigestiveActor(actor);const f=actor.physiology,s=slotFor(f);
 if(!s)return null;
 const physical=rowsFor(f,s,true),p=BIOLOGY_PROFILES[f.profile];
 if(!Number.isFinite(mass)||mass<=0)return {ok:false,code:'INVALID_MATERIAL'};
 if(physical.reduce((n,r)=>n+r.remainingMassGrams,0)+mass>p.stomachCapacityGrams)return {ok:false,code:'TOO_FULL'};
 if(!s.active&&f.stomach.length<R.maxDigestiveInputs)return null;
 const split=projectedSplit(f,s,physical);
 if(split.pending.length>=R.maxDigestiveInputs||split.residues.length>=RESEARCH_RESIDUE_LIMIT)
   return {ok:false,code:'DIGESTIVE_EVIDENCE_BUSY'};
 return {ok:true,code:'CAN_SWALLOW'};
}
function commitSplit(f,s,split){
 if(!s.active){s.active=true;f.researchDigestiveResidueVersion=RESEARCH_RESIDUE_VERSION;}
 f.stomach=split.pending;s.residues=split.residues;f.researchDigestiveResidues=s.residues;
 s.expectedPending=[...f.stomach];s.expectedResidues=[...s.residues];
}
function prepareResearchDigestiveAdmission(actor,mass){
 const f=actor.physiology,s=slotFor(f);
 if(!s)return;
 const check=researchDigestiveAdmission(actor,mass);
 if(check&&!check.ok)bad('ADMISSION_CHANGED');
 if(s.active||f.stomach.length===R.maxDigestiveInputs)commitSplit(f,s,projectedSplit(f,s,rowsFor(f,s,true)));
}
function registerResearchDigestiveInput(actor,input){
 const f=actor.physiology,s=slotFor(f);if(!s)return;
 if(!sameRefs(f.stomach,[...s.expectedPending,input])||!sameRefs(s.residues,s.expectedResidues)||s.order.has(input)||f.stomach.length>R.maxDigestiveInputs)bad('NEW_INPUT');
 s.order.set(input,s.next++);s.snapshots.set(input,Object.freeze({...input}));s.expectedPending=[...f.stomach];rowsFor(f,s,true);
}
function beginResearchPhysicalDigest(f){
 const s=slotFor(f);return s?rowsFor(f,s,true):f.stomach;
}
function isResearchClosedResidue(f,input){
 const s=slotFor(f);return !!s?.active&&s.residues.includes(input);
}
function endResearchPhysicalDigest(f,remaining){
 const s=slotFor(f);if(!s){f.stomach=remaining;return;}
 for(const x of remaining){
   if(!s.order.has(x))bad('UNREGISTERED_ROW');
   s.snapshots.set(x,Object.freeze({...x}));
 }
 if(!s.active){f.stomach=remaining;s.expectedPending=[...remaining];rowsFor(f,s,true);return;}
 // Old residues which actually finished are retired from physical storage;
 // closed but unfinished rows remain the identical physical objects.
 s.residues=s.residues.filter(x=>remaining.includes(x));
 f.researchDigestiveResidues=s.residues;
 commitSplit(f,s,projectedSplit(f,s,remaining));rowsFor(f,s,true);
}

return Object.freeze({enableResearchDigestiveResidues,assertResearchDigestiveActor,physicalDigestiveRows,researchDigestiveSaveMarker,researchDigestiveIntegrityError,researchDigestiveAdmission,prepareResearchDigestiveAdmission,registerResearchDigestiveInput,beginResearchPhysicalDigest,endResearchPhysicalDigest,isResearchClosedResidue});
}
