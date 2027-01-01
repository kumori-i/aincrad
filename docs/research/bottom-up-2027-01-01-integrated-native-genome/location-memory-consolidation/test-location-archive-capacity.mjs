import a from 'node:assert/strict';import {createConsolidatedLocationFamiliarity as create,CONSOLIDATED_LOCATION_RULES as R} from './consolidated-location-familiarity.mjs';
const s={actor:'a',session:'s',epoch:0,scene:'v'},m=create(s);let seen=0,t=0;
while(!m.stats().saturated&&seen<50000){t+=R.step;const id='independent-'+seen++;m.receive({...s,t,at:t/60,position:{x:0,y:0},awake:true,cues:[{id,position:{x:100,y:0},motion:'still',appearance:{shape:'form',texture:'t',color:'c'}}]});}
const z=m.stats();a.equal(z.saturated,true);a.ok(z.archiveFill>=R.maxArchiveFill);a.ok(z.retained<=R.limit);a.equal(z.archiveBytes,4096);a.equal(m.query({...s,t:t+1,at:(t+1)/60,position:{x:0,y:0}}).reason,'archive-limit');
console.log(JSON.stringify({seenBeforeConservativeArchiveStop:seen,stats:z,authority:false}));
