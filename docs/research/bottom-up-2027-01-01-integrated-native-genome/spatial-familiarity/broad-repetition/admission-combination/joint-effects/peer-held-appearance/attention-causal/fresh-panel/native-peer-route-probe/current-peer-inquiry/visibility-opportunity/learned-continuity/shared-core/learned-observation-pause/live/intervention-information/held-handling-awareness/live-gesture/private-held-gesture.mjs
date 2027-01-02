// Portable candidate representation: numeric hand-object trajectories
// and strictly earlier own completed paid examples. No peer labels.
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const N=8,MIN=4,MAX=64;
export function features(xs){
 if(xs.length<MIN)return null;
 const samples=xs.map(x=>{const g=x.geometry;if(!point(g.body)||!point(x.item.position))return null;return [x.item.position.x-g.body.x,x.item.position.y-g.body.y];});
 if(samples.some(x=>!x))return null;
 return Array.from({length:N},(_,i)=>{const u=i*(samples.length-1)/(N-1),j=Math.floor(u),k=Math.min(samples.length-1,j+1),t=u-j;return samples[j].map((v,l)=>v*(1-t)+samples[k][l]*t);}).flat();
}
const metric=(a,b)=>Math.sqrt(a.reduce((s,x,i)=>s+(x-b[i])**2,0)/a.length);
export function predict(earlier,x){
 // Require at least two distinct own target identities per candidate
 // motor, and a separated runner-up. No label-specific threshold.
 const grouped=new Map();for(const r of earlier){if(!grouped.has(r.motor))grouped.set(r.motor,new Map());grouped.get(r.motor).set(r.target,r);}
 const options=[...grouped].filter(([,v])=>v.size>=2).map(([motor,rs])=>{const ranked=[...rs.values()].map(r=>({r,d:metric(x,r.x)})).sort((a,b)=>a.d-b.d);return {motor,d:(ranked[0].d+ranked[1].d)/2,events:ranked.slice(0,2).map(y=>y.r.event)};}).sort((a,b)=>a.d-b.d);
 if(options.length<2)return {reason:'insufficient-own-distinct-contrast',options};
 // Distance may be used only if no ambiguous competing representation;
 // do not assume unseen peer movement matches any learned action.
 const q=options[0],r=options[1];if(!(q.d<r.d&&q.d<=2.5&&r.d-q.d>=1))return {reason:'ambiguous-or-unknown',options};
 return {reason:'tentative-own-pattern-match',motor:q.motor,options};
}
