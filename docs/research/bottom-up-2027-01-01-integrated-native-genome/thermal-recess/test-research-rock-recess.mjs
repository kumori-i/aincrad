import a from 'node:assert/strict';
import {createOzarkWorldGeometry} from '../route-choice-v1/fresh/source/src/ozark-world-geometry.js';
import {createOzarkState} from '../route-choice-v1/fresh/source/src/ozark-save.js';
import {environmentConditions,tickEnvironment} from '../route-choice-v1/fresh/source/src/environment.js';
import {createNpc} from '../route-choice-v1/fresh/source/src/npc-state.js';
import {tickPhysiology} from '../route-choice-v1/fresh/source/src/biology.js';
import {ENV_RULES} from '../route-choice-v1/fresh/source/src/config.js';
import {createResearchRockRecesses as layerFactory} from './research-rock-recess.mjs';
const g=createOzarkWorldGeometry(),layer=layerFactory(g,{caveTemperature:ENV_RULES.caveTemperature}),layer2=layerFactory(g);
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},reject=f=>{a.throws(f);checks++};
reject(()=>layerFactory({}));reject(()=>layerFactory(g,{caveTemperature:99}));reject(()=>layer.near({x:NaN,y:0},400));reject(()=>layer.near({x:0,y:0},Infinity));reject(()=>layer.covers({x:0,y:0},-1));reject(()=>layer.observe({x:0,y:0},5001));
let roof=null,query=null;
// Uniform coarse world scan for a physical-unit fixture, never an agent site
// selection or a supplied landmark in a behavioral learning test.
for(let y=g.bounds.minY+1000;y<g.bounds.maxY-1000&&!roof;y+=1600)for(let x=g.bounds.minX+1000;x<g.bounds.maxX-1000&&!roof;x+=1600){
 query={x,y};roof=layer.near(query,800)[0]??null;
}
ok(roof);eq(layer.near(query,800),layer2.near(query,800));
const p=roof.center,edge={x:p.x+32,y:p.y},beyond={x:p.x+32.01,y:p.y};
eq(layer.covers(p)?.id,roof.id);eq(layer.covers(edge)?.id,roof.id);ok(layer.covers(beyond)?.id!==roof.id);ok(g.classify(p.x,p.y,10,'walk').reason==='dry-ground');
const visible=layer.observe(p,0);ok(visible.some(x=>x.id===roof.id));eq(Object.keys(visible.find(x=>x.id===roof.id)).sort(),['appearance','id','motion','position']);
const far={x:p.x+401,y:p.y};ok(!layer.observe(far,400).some(x=>x.id===roof.id));
const env=createOzarkState(g,{communicationSeed:1}).environment;tickEnvironment(env,3120);
const mk=id=>Object.assign(createNpc({id,mode:'discovery',seed:74193}),{position:{...p},thermal:{hot:0,cold:80,wetness:90}});
const ordinary=mk('aster'),covered=mk('mira');
const base=environmentConditions(env,ordinary),protectedClimate=layer.climate(base,covered);
ok(base.feltTemperature<14);eq(base.sheltered,false);eq(protectedClimate.feltTemperature,18);eq(protectedClimate.wind,0);eq(protectedClimate.raining,false);eq(protectedClimate.sheltered,true);eq(layer.climate(base,{scene:'other',position:p}),base);eq(layer.climate(base,{scene:'valley',position:{...beyond}}),base);
const frozenBefore=JSON.stringify(base);
for(let i=0;i<60*60;i++){tickPhysiology(ordinary,1/60,base);tickPhysiology(covered,1/60,protectedClimate);}
eq(JSON.stringify(base),frozenBefore);ok(ordinary.thermal.cold>80);ok(covered.thermal.cold<80);ok(covered.thermal.cold<ordinary.thermal.cold);ok(covered.thermal.wetness<=ordinary.thermal.wetness);
console.log(JSON.stringify({checks,fixture:roof,elapsed:60,base:{feltTemperature:base.feltTemperature,sheltered:base.sheltered,raining:base.raining},protectedClimate:{feltTemperature:protectedClimate.feltTemperature,sheltered:protectedClimate.sheltered,raining:protectedClimate.raining},actualPhysiology:{ordinary:ordinary.thermal,covered:covered.thermal},learningClaim:false},null,2));
