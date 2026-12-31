import {createConsolidatingPredictor} from './consolidating-predictor.mjs';
import {outcomes,attest,fromStart} from './native-prediction-port.mjs';
export function createNativeConsolidationPort(scope){
 const model=createConsolidatingPredictor(scope.actor,scope.session,scope.epoch,outcomes,attest);let closed=false;
 function forecast(c){if(closed||c?.actorId!==scope.actor)return null;const q=fromStart(c);if(!q||q.session!==scope.session||q.epoch!==scope.epoch)return null;const prediction=model.predict(q);return prediction?{query:q,prediction}:null;}
 function receive(c){if(closed||c?.actorId!==scope.actor||c.completion?.token?.session!==scope.session||c.completion.token.epoch!==scope.epoch)return null;return model.receive(c);}
 return Object.freeze({forecast,receive,stats:model.stats,inspect:()=>({recent:model.inspect(),archive:model.inspectArchive()}),close(){if(closed)return;closed=true;model.close();}});
}
