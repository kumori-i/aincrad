from pathlib import Path
for base,out,arm_index in [('loose-live-run.mjs','residue-native-run.mjs',7),('output-goal-run.mjs','residue-goal-run.mjs',9)]:
 s=Path(base).read_text()
 s="import {enableResearchDigestiveResidues,physicalDigestiveRows,procedureFeedbackWitness,researchDigestiveIntegrityError} from './source/src/biology.js';\nimport {subscribeResearchDigestiveTransfer} from './source/src/research-digestive-transfer.js';\n"+s
 s=s.replace('[74196,74200]','[74196,74197,74200]')
 marker="s.npc=s.agents[0];s.agents.forEach(n=>bindOzarkWorldAgent(n,g,s));"
 assert s.count(marker)==1
 s=s.replace(marker,marker+f"""
const residueArm=process.argv[{arm_index}];a.ok(['on','off'].includes(residueArm));
if(residueArm==='on')for(const n of s.agents)enableResearchDigestiveResidues(n);
const metabolicReceipts=[],digestiveTransfers=[],authenticBodyFeedback=[],witnessSeen=new Set();
function digestiveSnapshot(n){{
 const f=n.physiology,rs=physicalDigestiveRows(f);
 return {{at:n.elapsed,epoch:n.epoch,marker:f.researchDigestiveResidueVersion??null,pending:f.stomach.length,residues:f.researchDigestiveResidues?.length??0,mass:rs.reduce((s,x)=>s+x.remainingMassGrams,0),massIds:rs.map(x=>x.id),physical:rs.map(x=>({{id:x.id,remainingMassGrams:x.remainingMassGrams,remainingKcal:x.remainingKcal,remainingWaterMl:x.remainingWaterMl,originalMassGrams:x.originalMassGrams,originalKcal:x.originalKcal,originalWaterMl:x.originalWaterMl,actionId:x.actionId,objectId:x.objectId,at:x.at}})),totals:structuredClone(f.totals),body:bodySignals(n)}};
}}
let metabolicBefore=new Map();
""")
 old="try{\n for(let t=1;t<=Math.round(seconds/CONFIG.fixedStep);t++){\n  tick=t;s.elapsed+=CONFIG.fixedStep;rt.tick(CONFIG.fixedStep);"
 new="""const stopTransferAudit=subscribeResearchDigestiveTransfer(s.environment.ecology,event=>digestiveTransfers.push({t:tick,event}));
try{
 for(let t=1;t<=Math.round(seconds/CONFIG.fixedStep);t++){
  tick=t;metabolicBefore=new Map();
  for(const n of s.agents)if(['sample','drink'].includes(n.active?.request?.type))metabolicBefore.set(n.id,digestiveSnapshot(n));
  s.elapsed+=CONFIG.fixedStep;rt.tick(CONFIG.fixedStep);"""
 assert s.count(old)==1;s=s.replace(old,new)
 old="    if(row.kind==='completion'){"
 new="""    if(row.kind==='completion'){
     if(['sample','drink'].includes(row.request?.type)){
      const before=metabolicBefore.get(actorId)??null,after=digestiveSnapshot(n);
      const error=researchDigestiveIntegrityError(n.physiology);a.equal(error,null);
      metabolicReceipts.push({t,actor:actorId,request:row.request,event:row.eventId,receipt:structuredClone(row),before,after});
     }"""
 assert s.count(old)==1;s=s.replace(old,new)
 old="  for(const n of s.agents)learners.get(n.id)?.social?.flush(t);"
 new="""  for(const n of s.agents){
   for(const fx of n.physiology.feedback){const id=n.id+'|'+n.epoch+'|'+fx.id;if(witnessSeen.has(id))continue;witnessSeen.add(id);const witness=procedureFeedbackWitness(n,fx);
    if(witness)authenticBodyFeedback.push({t,actor:n.id,epoch:n.epoch,feedback:structuredClone(fx),authentic:true});}
  }
  for(const n of s.agents)learners.get(n.id)?.social?.flush(t);"""
 assert s.count(old)==1;s=s.replace(old,new)
 if base=='loose-live-run.mjs':
  old="w(panel+'-loose-'+i+'.json',JSON.stringify({site,seconds,ecologyValidation"
  new="w(panel+'-residue-'+residueArm+'-'+i+'.json',JSON.stringify({site,seconds,residueArm,metabolicReceipts,digestiveTransfers,authenticBodyFeedback,ecologyValidation"
 else:
  old="w(panel+'-output-goal-'+goalArm+'-'+i+'.json',JSON.stringify({site,seconds,procedureArm"
  new="w(panel+'-residue-goal-'+goalArm+'-'+residueArm+'-'+i+'.json',JSON.stringify({site,seconds,residueArm,metabolicReceipts,digestiveTransfers,authenticBodyFeedback,procedureArm"
 assert s.count(old)==1;s=s.replace(old,new)
 s=s.replace("try{stopExpressionWitness();rt.dispose();}","try{stopTransferAudit();stopExpressionWitness();rt.dispose();}")
 Path(out).write_text(s)
