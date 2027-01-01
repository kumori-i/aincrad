// Read-only research transaction observation. Private laboratory subscriber;
// no physiology or raw material value crosses into a controller.
const observers=new WeakMap();
export function subscribeResearchDigestiveTransfer(ecology,observer){
 if(!ecology||typeof observer!=='function'||observers.has(ecology))throw new Error('bad research transfer observer');
 observers.set(ecology,observer);return ()=>{if(observers.get(ecology)===observer)observers.delete(ecology);};
}
export function researchTransferObserved(ecology){return observers.has(ecology);}
export function observeResearchDigestiveTransfer(ecology,event){
 const observer=observers.get(ecology);if(observer)observer(structuredClone(event));
}
