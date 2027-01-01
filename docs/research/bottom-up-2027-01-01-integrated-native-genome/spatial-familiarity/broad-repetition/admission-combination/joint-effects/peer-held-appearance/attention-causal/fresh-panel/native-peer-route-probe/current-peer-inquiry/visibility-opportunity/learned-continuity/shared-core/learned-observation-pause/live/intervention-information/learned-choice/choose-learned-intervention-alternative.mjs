// Candidate-only existing native choice from actual earlier own comparable
// action exposure predictions. Keep physical skill evidence separate.
import {compareOwnInterventionInformation} from './compare-own-intervention-information.mjs';
const no=reason=>({reason,authority:false}),safe=b=>b&&b.overall==='settled'&&['content','peckish'].includes(b.hunger)&&b.thirst==='quenched'&&['steady','waning'].includes(b.energy)&&b.thermal==='comfortable'&&['easy breathing','breathing hard'].includes(b.stamina)&&['fresh','tired'].includes(b.fatigue)&&['alert','drowsy'].includes(b.sleepiness)&&b.pain==='none'&&b.sleep==='awake',allowed=new Set(['move','inspect_object','strike','pull','grasp','catch']);
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),K=['actor','session','epoch','scene'];
export function chooseLearnedInterventionAlternative(scope,v,attest){
 if(!scope||!v?.scope||!K.every(k=>scope[k]===v.scope[k])||v.actor!==scope.actor||v.optional!==true||v.protected!==false||v.currentKnownUseful!==false||v.lifecycle!=='AWAKE'||!safe(v.body)||typeof attest!=='function')return no('scope-body-or-priority');
 if(!v.base||!Number.isFinite(v.base.score)||!allowed.has(v.base.action?.type)||!Array.isArray(v.choices)||!same(v.choices[0],v.base)||!Array.isArray(v.forecasts)||!Array.isArray(v.effectSupport))return no('invalid-native-menu');
 const p=attest(scope,v.forecasts);if(!p||!same(p,v.forecasts))return no('unattested-own-prediction');
 const baseForecast=p.find(x=>x.action===v.base.action.type)?.estimate??null,baseSupport=v.effectSupport.find(x=>x.index===0)?.positive??false,byType=new Map();
 for(let index=1;index<v.choices.length;index++){const x=v.choices[index];if(!allowed.has(x.action?.type)||x.action.type===v.base.action.type||!Number.isFinite(x.score))continue;const old=byType.get(x.action.type);if(!old||old.x.score<x.score)byType.set(x.action.type,{x,index});}
 const options=[];
 for(const [type,{x,index}] of byType){const candidateSupport=v.effectSupport.find(z=>z.index===index)?.positive??false;if(baseSupport&&!candidateSupport)continue;
  const candidate=p.find(z=>z.action===type)?.estimate??null,comparison=compareOwnInterventionInformation(baseForecast,candidate,{protectedChoice:false,knownUseful:false,nativeGap:v.base.score-x.score});
  if(comparison.reason==='candidate-own-information-dominance')options.push({index,choice:x,comparison});}
 options.sort((a,b)=>a.comparison.nativeGap-b.comparison.nativeGap||a.index-b.index);
 return options.length?{reason:'eligible-own-intervention-choice',authority:false,base:v.base,...options[0]}:no('no-comparable-dominant-native-choice');
}
