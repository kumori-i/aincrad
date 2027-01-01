import fs from 'node:fs';import {createOzarkWorldGeometry} from '../route-choice-v1/fresh/source/src/ozark-world-geometry.js';
import {createResearchRockRecesses} from './research-rock-recess.mjs';
const layer=createResearchRockRecesses(createOzarkWorldGeometry()),results=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path)),out=[];
 for(const id of d.final.map(x=>x.id)){
  let current=null;const episodes=[];
  for(const x of d.frames.filter(x=>x.actor===id)){
   const roof=layer.covers(x.position);
   if(roof){if(current&&current.id===roof.id&&x.t===current.last+15){current.last=x.t;current.samples++;}
    else{current={id:roof.id,first:x.t,last:x.t,samples:1,at:x.at,position:x.position};episodes.push(current);}
   }else current=null;
  }
  out.push({actor:id,episodes,distinct:new Set(episodes.map(x=>x.id)).size,framesInside:episodes.reduce((n,x)=>n+x.samples,0)});
 }
 results.push({seed:d.site.ecologySeed,out});
}
const result={results,interpretation:'Geometric counterfactual on native historical sampled poses, not actual cover exposure; between-frame occupancy unresolved.'};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
