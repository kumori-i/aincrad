// Curiosity from an observed discrepancy of appearance details: support
// an actual optional experiment only when the individual knows the motor
// effect on similar sources, but the visible current detail is unfamiliar.
// No encoded source kind or desired material.
export const SOURCE_DETAIL_INQUIRY_RULES=Object.freeze({nearTie:1.5,maxOptions:64});
const R=SOURCE_DETAIL_INQUIRY_RULES,str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite,no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function sourceDetailInquiry({options,forecasts,bodySafe,protectedRank,knownBase,alreadyTried}={}){
 if(!Array.isArray(options)||options.length<2||options.length>R.maxOptions||!Array.isArray(forecasts)||forecasts.length!==options.length||!Array.isArray(alreadyTried)||alreadyTried.length!==options.length||alreadyTried.some(v=>typeof v!=='boolean')||typeof bodySafe!=='boolean'||typeof protectedRank!=='boolean'||typeof knownBase!=='boolean')return no('invalid-current-menu');
 if(!bodySafe||protectedRank)return no('native-priority');if(knownBase)return no('preserve-known-base');
 const valid=x=>x&&str(x.target)&&str(x.motor)&&str(x.cue)&&(x.detail===null||str(x.detail))&&finite(x.score)&&typeof x.admissible==='boolean';
 const base=options[0];if(!valid(base)||!base.admissible)return no('invalid-native-base');
 if(!alreadyTried[0]&&forecasts[0]?.unseenVisibleDetail===true)return no('ordinary-already-tests-unfamiliar-detail');
 const candidates=[];for(let i=1;i<options.length;i++){const o=options[i],p=forecasts[i],gap=base.score-o?.score;
  if(!valid(o)||!o.admissible||alreadyTried[i]||o.target===base.target||!(gap>0&&gap<R.nearTie)||p?.authority!==false||p.unseenVisibleDetail!==true||!p.basic?.count)continue;
  candidates.push({index:i,target:o.target,motor:o.motor,detail:o.detail,gap,priorSourceCount:p.basic.count});
 }
 candidates.sort((a,b)=>a.gap-b.gap||b.priorSourceCount-a.priorSourceCount||a.index-b.index);
 return candidates.length?no('eligible-detail-inquiry',candidates[0]):no('no-novel-admissible-detail');
}
