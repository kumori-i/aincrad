// A diagnostic subset of the frozen route estimator: isolate a learned
// physical-effect preference from merely minimizing geometric distance.
// No alternative outcomes enter the selection condition.
export function contextOverGeometryRoute(options,result){
 const no=(reason,extra={})=>({reason,index:0,authority:false,uncertain:true,...extra});
 if(result?.reason!=='eligible-same-endpoint-route-reassessment'||!Array.isArray(options)||!Number.isFinite(options[0]?.cost))return no('no-initial-supported-route');
 const alternatives=result.options.filter(x=>Number.isFinite(options[x.index]?.cost)&&options[x.index].cost>=options[0].cost).map(x=>({...x,geometricBase:options[0].cost,geometricCandidate:options[x.index].cost}));
 if(!alternatives.length)return no('no-context-over-geometry-opportunity');
 return no('eligible-context-over-geometry-route',{index:alternatives[0].index,conditionalBase:result.conditionalBase,options:alternatives});
}
