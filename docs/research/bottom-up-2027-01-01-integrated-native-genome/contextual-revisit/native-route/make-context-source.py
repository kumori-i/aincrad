from pathlib import Path
import sys
root=Path(sys.argv[1])
p=root/'src/discovery.js';s=p.read_text()
a='chooseThermalOptional=null,observeSpatialOptional=null}={})'
assert s.count(a)==1;s=s.replace(a,'chooseThermalOptional=null,observeSpatialOptional=null,observeContextOptional=null}={})')
# The context experiment runs after ordinary safety, learned/procedure,
# optional ranks and unfamiliar-location novelty. It may only rank an
# exact visible feasible route, without touching ordinary RNG.
anchor="    if(routeOrigins)observeLateOptional(structuredClone({choices:choices.map(c=>({action:c.action,score:c.score,origin:routeOrigins.get(c)??null})),selected:choices.indexOf(selected),sequence:choices.indexOf(sequence),freeHand:choices.indexOf(freeHand)}));"
assert s.count(anchor)==1
s=s.replace(anchor,'''    // Optional research-only inquiry about a familiar visible location
    // under a newly sensed context. Earlier ordinary/body/learned and
    // generic spatial novelty choices have already won where appropriate.
    if(typeof observeContextOptional==='function'){
      const before=npc.rng,recoveryProtected=hasPendingRecoveryRoute(npc);
      const protectedRank=recoveryProtected||selected!==choices[0]||selected===sequence||selected===freeHand;
      const raw=observeContextOptional({phase:'query',selected:structuredClone(selected.action)});
      const result=[];
      for(const c of Array.isArray(raw)?raw.slice(0,16):[]){
        if(!c||typeof c.id!=='string'||!Number.isFinite(c.position?.x)||!Number.isFinite(c.position?.y)||
          distance(npc.position,c.position)<=40||distance(npc.position,c.position)>NPC_RULES.visionRadius||
          !actorLineOfSight(npc,npc.position,c.position))continue;
        const option=routeTarget(npc,c.position);
        result.push({id:c.id,position:{...c.position},option:option?structuredClone(option):null,
          alreadyOffered:!!(option&&choices.some(z=>z.action.type==='move'&&z.action.target?.x===option.target.x&&z.action.target?.y===option.target.y))});
      }
      const proposal=observeContextOptional({phase:'routes',result,selected:structuredClone(selected.action),
        base:{action:structuredClone(selected.action),score:selected.score,origin:routeOrigins?.get(selected)??null},
        protected:protectedRank,recoveryProtected,rngUnchanged:npc.rng===before});
      if(!protectedRank&&proposal?.reason==='eligible-context-revisit'&&proposal.authority===false&&
        Number.isFinite(proposal.choice?.score)&&proposal.choice.score>selected.score&&
        result.some(r=>r.id===proposal.choice.id&&r.option?.type==='move'&&distance(r.option.target,r.position)<=40&&
           r.option.target.x===proposal.choice.action?.target?.x&&r.option.target.y===proposal.choice.action?.target?.y)){
        const option={action:structuredClone(proposal.choice.action),score:proposal.choice.score,reason:'A previously observed location under different personally sensed conditions offers another optional experiment.'};
        choices.push(option);selected=option;
      }
    }
'''+anchor)
p.write_text(s)
p=root/'src/controller.js';s=p.read_text()
a="observeSpatialOptional:this.experimentalDiscovery?.observeSpatial?(data=>this.experimentalDiscovery.observeSpatial(n,data)):null});"
assert s.count(a)==1
s=s.replace(a,"observeSpatialOptional:this.experimentalDiscovery?.observeSpatial?(data=>this.experimentalDiscovery.observeSpatial(n,data)):null,observeContextOptional:this.experimentalDiscovery?.observeContext?(data=>this.experimentalDiscovery.observeContext(n,data)):null});")
p.write_text(s)
