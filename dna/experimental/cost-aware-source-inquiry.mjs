import {sourceDetailInquiry} from './source-detail-inquiry.mjs';
const no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
const band=x=>x?.authority===false&&x.reason==='own-operation-cost-estimate'&&Array.isArray(x.empiricalResidualBand)&&x.empiricalResidualBand.length===2&&x.empiricalResidualBand.every(Number.isFinite)&&x.empiricalResidualBand[0]>=0&&x.empiricalResidualBand[1]>=x.empiricalResidualBand[0];
export function costAwareSourceInquiry(args,estimates){
 const original=sourceDetailInquiry(args);if(original.reason!=='eligible-detail-inquiry')return no('no-ordinary-detail-inquiry');
 if(!Array.isArray(estimates)||estimates.length!==args.options.length)return no('invalid-cost-estimates');
 const old=args.options[original.index],p=estimates[original.index];if(!band(p))return no('unknown-original-paid-cost');
 const candidates=[];
 for(let i=1;i<args.options.length;i++){const o=args.options[i],e=estimates[i];if(i===original.index||o.target!==old.target||o.cue!==old.cue||o.detail!==old.detail||o.motor===old.motor||!band(e)||e.empiricalResidualBand[1]>=p.empiricalResidualBand[0])continue;
  const r=sourceDetailInquiry({...args,options:[args.options[0],o],forecasts:[args.forecasts[0],args.forecasts[i]],alreadyTried:[args.alreadyTried[0],args.alreadyTried[i]]});if(r.reason==='eligible-detail-inquiry')candidates.push({index:i,upper:e.empiricalResidualBand[1],target:o.target,motor:o.motor,detail:o.detail});
 }
 candidates.sort((a,b)=>a.upper-b.upper||a.index-b.index);
 return candidates.length?no('eligible-lower-cost-same-question',{...candidates[0],originalIndex:original.index,originalMotor:old.motor,originalLower:p.empiricalResidualBand[0]}):no('no-equivalent-lower-cost-inquiry');
}
