// Only values already in the native visible appearance cue are exposed.
export const appearanceKeys=Object.freeze(['shape','color','texture']);
export function appearanceFeatures(cue){
 try{const f=JSON.parse(cue);if(!Array.isArray(f)||f.length!==appearanceKeys.length||f.some(x=>typeof x!=='string'||!x))return null;return Object.fromEntries(appearanceKeys.map((k,i)=>[k,f[i]]));}catch{return null;}
}
