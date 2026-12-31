// Separate genome mechanisms submit scoped candidate choices; inherited
// arbitration selects a valid existing action, never creates a new one.
// Priority is initial design, not a learned task or utility score.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const higherLifetime=new Set(['custody-reuse','detach-reuse','peer-motion','predictive-curiosity']);
export function arbitrateGenome(trace,{body,intention,lifetime,attention}){
 if(!trace||trace.selected!==0||trace.sequence===0||trace.freeHand===0||!Array.isArray(trace.choices)||!trace.choices.length)return {reason:'priority-or-menu'};
 const valid=p=>p?.reason==='eligible'&&Number.isInteger(p.index)&&p.index>0&&p.index<trace.choices.length&&p.index!==trace.sequence&&p.index!==trace.freeHand&&same(p.choice,trace.choices[p.index]);
 const options=[['body',body],['intention',intention],['lifetime',lifetime],['attention',attention]].filter(([,p])=>valid(p));
 const by=k=>options.find(([n])=>n===k);
 const x=by('body')??by('intention')??(higherLifetime.has(lifetime?.mechanism)?by('lifetime'):null)??by('attention')??by('lifetime');
 if(!x)return {reason:'no-genome-proposal',coeligible:[]};
 const [module,p]=x;
 return {...structuredClone(p),kind:module==='lifetime'?p.mechanism:module==='body'?p.kind:module,assemblyModule:module,coeligible:options.map(([module,z])=>({module,kind:z.kind??z.mechanism??module,index:z.index}))};
}
