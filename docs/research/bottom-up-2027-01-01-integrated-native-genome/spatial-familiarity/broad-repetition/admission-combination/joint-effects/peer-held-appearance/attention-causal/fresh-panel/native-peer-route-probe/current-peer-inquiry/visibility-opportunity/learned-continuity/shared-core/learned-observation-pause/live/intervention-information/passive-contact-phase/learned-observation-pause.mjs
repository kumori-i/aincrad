// Candidate-only generic observation pause, no social reward or action
// authority. A learned context predicts personally witnessed information
// during the same fixed window. Use a bounded existing novelty scale;
// the earlier unconditioned estimate must NOT already beat the ordinary
// choice. Preserve body, known own effects and every earlier rank.
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0,scopeOk=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,x)=>scopeOk(s)&&x&&K.every(k=>s[k]===x[k]),no=reason=>({reason,authority:false});
const safe=b=>b&&b.overall==='settled'&&['content','peckish'].includes(b.hunger)&&b.thirst==='quenched'&&['steady','waning'].includes(b.energy)&&b.thermal==='comfortable'&&['easy breathing','breathing hard'].includes(b.stamina)&&['fresh','tired'].includes(b.fatigue)&&['alert','drowsy'].includes(b.sleepiness)&&b.pain==='none'&&b.sleep==='awake';
export const LEARNED_OBSERVATION_PAUSE_RULES=Object.freeze({ordinaryNovelty:5,maximumLearnedIncrement:1.5,minimumContextWindows:2,windowSeconds:5});
const R=LEARNED_OBSERVATION_PAUSE_RULES,prob=x=>Number.isFinite(x)&&x>=0&&x<=1;
export function assessLearnedObservationPause(scope,v,attestForecast){
 if(!match(scope,v?.scope)||v.actor!==scope.actor||v.optional!==true||v.protected!==false||v.currentKnownUseful!==false||v.visible!==true||v.lifecycle!=='AWAKE'||!safe(v.body)||typeof attestForecast!=='function')return no('scope-body-or-priority');
 if(!v.base||!Number.isFinite(v.base.score)||!['move','inspect_object','strike','pull','grasp','catch'].includes(v.base.action?.type))return no('preserve-incumbent');
 const p=attestForecast(scope,v.forecast);
 if(!p||JSON.stringify(p)!==JSON.stringify(v.forecast)||p.authority!==false||p.horizonSeconds!==R.windowSeconds||p.t!==v.t||!prob(p.general)||!prob(p.conditioned)||!Number.isSafeInteger(p.generalCount)||!Number.isSafeInteger(p.contextCount)||p.contextCount<R.minimumContextWindows||p.generalCount<p.contextCount)return no('no-attested-learned-opportunity');
 if(p.conditioned<=p.general)return no('no-conditioned-information-increase');
 const baseline=R.ordinaryNovelty+R.maximumLearnedIncrement*p.general,score=R.ordinaryNovelty+R.maximumLearnedIncrement*p.conditioned;
 if(baseline>v.base.score)return no('preserve-independent-novelty');
 if(score<=v.base.score)return no('no-learned-near-tie');
 return {reason:'eligible-observation-pause',authority:false,choice:{type:'wait',seconds:R.windowSeconds},base:v.base,baseline,score,forecast:p};
}
