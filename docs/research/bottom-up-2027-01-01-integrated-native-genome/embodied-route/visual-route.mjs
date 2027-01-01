const finite=Number.isFinite;
export function visualRoute(perception,action,tile,vision){
 const p=perception?.position,q=action?.target;
 if(!p||!q||![p.x,p.y,q.x,q.y,tile,vision].every(finite)||tile<=0||vision<=0||!['move','swim','climb'].includes(action.type)||!Array.isArray(perception.cells))return null;
 const dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);if(len<1)return null;
 const cells=perception.cells.filter(c=>c.scene===perception.scene&&c.observedAt===perception.at&&finite(c.x)&&finite(c.y)&&typeof c.terrain==='string'&&Math.hypot(c.x-p.x,c.y-p.y)<=vision+1e-8);
 const nearest=[...cells].sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)||a.key.localeCompare(b.key))[0];
 const corridor=cells.filter(c=>{const x=c.x-p.x,y=c.y-p.y,along=(x*dx+y*dy)/len,side=Math.abs(x*dy-y*dx)/len;return along>=0&&along<=Math.min(len,vision)&&side<=tile;});
 if(!corridor.length)return null;
 const near=nearest&&Math.hypot(nearest.x-p.x,nearest.y-p.y)<=tile?nearest.terrain:null,tokens=[...new Set(corridor.map(x=>x.terrain))].sort();
 return {cue:JSON.stringify([near,tokens]),near,tokens,visibleCells:corridor.length,distance:len};
}
