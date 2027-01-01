// Numerical judgment about explanatory reliability rather than action reward.
export function createForecastMixture(experts){
 if(!Array.isArray(experts)||new Set(experts).size!==experts.length||experts.length<2||experts.some(k=>typeof k!=='string'||!k))throw Error('invalid experts');
 const names=[...experts],dims=new Map();
 function weights(d){const loss=dims.get(d)??names.map(()=>0),m=Math.min(...loss),raw=loss.map(x=>Math.exp(m-x)),norm=raw.reduce((a,b)=>a+b,0);return raw.map(x=>x/norm);}
 function probabilities(p){if(!p||names.some(k=>!Number.isFinite(p[k])||p[k]<0||p[k]>1))throw Error('invalid probabilities');return names.map(k=>p[k]);}
 return Object.freeze({forecast(d,p){const ps=probabilities(p),w=weights(d);return {p:ps.reduce((s,v,i)=>s+v*w[i],0),weights:Object.fromEntries(names.map((n,i)=>[n,w[i]]))};},
 observe(d,p,y){if(y!==0&&y!==1)throw Error('invalid observation');const ps=probabilities(p),loss=dims.get(d)??names.map(()=>0);dims.set(d,loss.map((v,i)=>v+(ps[i]-y)**2));},
 inspect(){return Object.fromEntries([...dims].map(([d])=>[d,Object.fromEntries(names.map((n,i)=>[n,weights(d)[i]]))]));}});
}
