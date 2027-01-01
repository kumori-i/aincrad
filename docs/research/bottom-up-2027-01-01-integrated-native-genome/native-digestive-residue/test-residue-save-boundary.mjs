import a from 'node:assert/strict';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkState,OZARK_SAVE_KEY,writeOzarkSave,loadOzarkSave,getOzarkSaveFailure} from './source/src/ozark-save.js';
import {retainedProofIntegrityError} from './source/src/proof-retention.js';
const g=createOzarkWorldGeometry();let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;};
function disk(init=[]){const m=new Map(init);let writes=0;return {getItem:k=>m.get(k)??null,setItem(k,v){writes++;m.set(k,v);},get writes(){return writes;}};}
const state=createOzarkState(g),s=disk([['unrelated','keep']]);eq(writeOzarkSave(s,state,g),true);const old=s.getItem(OZARK_SAVE_KEY),n=s.writes;eq(typeof old,'string');
for(const field of ['researchDigestiveResidueVersion','researchDigestiveResidues']){
 state.agents[0].physiology[field]=field.endsWith('Version')?1:[];
 eq(retainedProofIntegrityError(state.agents[0]),'research-digestive-format-not-persistable');
 eq(writeOzarkSave(s,state,g),false);eq(getOzarkSaveFailure(state),'live-validation');eq(s.writes,n);eq(s.getItem(OZARK_SAVE_KEY),old);eq(s.getItem('unrelated'),'keep');
 delete state.agents[0].physiology[field];
 const copied=JSON.parse(old);copied.agents[0].physiology[field]=field.endsWith('Version')?1:[];
 const raw=JSON.stringify(copied),other=disk([[OZARK_SAVE_KEY,raw]]),loaded=loadOzarkSave(other,g);
 eq(loaded.blocked,true);eq(other.writes,0);eq(other.getItem(OZARK_SAVE_KEY),raw);
}
console.log(JSON.stringify({checks,existingMockBytesPreserved:true,researchFormatWriteAndLoadRejected:true,realSaveTouched:false}));
