// Analysis only: multiple authenticated feedback waves from a single
// ingestion are not independent experiments and "unchanged" in one wave
// is not a failed effect. Keep all waves and their time of recognition.
import a from 'node:assert/strict';
const axes=['hunger','thirst','energy'],key=x=>JSON.stringify([x.record.actor,x.record.session,x.record.epoch,x.record.ingestionId]);
export function groupEpisodes(rows){
 const grouped=new Map();for(const x of rows){const k=key(x);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(x);}
 return [...grouped.values()].map(xs=>{
  const x=xs[0],r=x.record;
  for(const y of xs)for(const k of ['actor','session','epoch','scene','sourceTarget','sourceCue','firstMotor','firstEvent','acquiredAt','outputTarget','outputCue','secondMotor','secondEvent','sampledAt','ingestionId'])a.equal(y.record[k],r[k],'consistent single ingestion '+k);
  return {...x,episodeRows:xs,actual:{adverse:xs.some(y=>y.record.pain!=='none'||y.record.effect==='discomfort'),
   positive:Object.fromEntries(axes.map(n=>[n,xs.some(y=>y.record[n]==='easing'&&y.record.pain==='none'&&y.record.effect!=='discomfort')])),waves:xs.map(y=>({recognitionEvent:y.record.recognitionEvent,recognizedAt:y.record.recognizedAt,delay:y.record.recognizedAt-r.sampledAt,effect:y.record.effect,hunger:y.record.hunger,thirst:y.record.thirst,energy:y.record.energy,pain:y.record.pain}))}};
 });
}
