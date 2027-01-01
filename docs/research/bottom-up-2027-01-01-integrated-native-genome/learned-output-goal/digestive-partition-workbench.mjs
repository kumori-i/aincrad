// Isolated design workbench, not native save format or admission authority.
// Partition active processing rows by whether new provenance evidence remains
// possible, retaining exact row objects and physical order. No row deleted.
import {classifyDigestiveEvidence} from './digestive-evidence-closure.mjs';
export const PARTITION_RULES=Object.freeze({pending:24,residues:128});
const issued=new WeakMap();
const finite=x=>Number.isFinite(x)&&x>=0;
export function partitionDigestiveRows(rows,profile){
 if(!Array.isArray(rows)||!profile||!finite(profile.stomachCapacityGrams)||profile.stomachCapacityGrams<=0)return null;
 const seen=new Set(),pending=[],residues=[];
 for(const [ordinal,input] of rows.entries()){
  if(!input||typeof input.id!=='string'||!input.id.length||seen.has(input.id))return null;
  const proof=classifyDigestiveEvidence(input,profile);if(proof.reason==='invalid-or-unknown')return null;
  seen.add(input.id);(proof.closed?residues:pending).push(Object.freeze({ordinal,input}));
 }
 if(pending.length>PARTITION_RULES.pending||residues.length>PARTITION_RULES.residues)return null;
 const mass=rows.reduce((n,r)=>n+r.remainingMassGrams,0);if(mass>profile.stomachCapacityGrams+1e-8)return null;
 const packet=Object.freeze({format:'isolated-digestive-partition-workbench-v1',pending:Object.freeze(pending),residues:Object.freeze(residues),mass,capacity:profile.stomachCapacityGrams,authority:false});
 issued.set(packet,rows.map(x=>({input:x,snapshot:JSON.stringify(x)})));return packet;
}
export function physicalOrdering(partition){
 if(!issued.has(partition)||partition?.format!=='isolated-digestive-partition-workbench-v1'||partition.authority!==false||!Array.isArray(partition.pending)||!Array.isArray(partition.residues))return null;
 const rows=[...partition.pending,...partition.residues].sort((a,b)=>a.ordinal-b.ordinal);
 if(rows.some((r,i)=>r.ordinal!==i||!r.input)||new Set(rows.map(r=>r.input.id)).size!==rows.length)return null;
 const original=issued.get(partition);
 if(rows.length!==original.length||rows.some((r,i)=>r.input!==original[i].input||JSON.stringify(r.input)!==original[i].snapshot))return null;
 return rows.map(r=>r.input);
}
export function projectAdmission(partition,mass){
 const no=reason=>({reason,eligible:false,authority:false});
 if(!physicalOrdering(partition)||!Number.isFinite(mass)||mass<=0)return no('invalid');
 if(partition.mass+mass>partition.capacity)return no('physical-full');
 if(partition.pending.length>=PARTITION_RULES.pending)return no('pending-evidence-backpressure');
 // New evidence can later become a closed residue. Bound the entire
 // hypothetical representation conservatively without further state changes.
 if(partition.pending.length+partition.residues.length>=PARTITION_RULES.pending+PARTITION_RULES.residues||partition.residues.length>=PARTITION_RULES.residues)return no('residual-accounting-backpressure');
 return {reason:'hypothetical-room',eligible:true,authority:false};
}
