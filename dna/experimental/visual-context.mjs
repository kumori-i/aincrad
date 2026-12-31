// Shared numeric/local sensory appearance descriptor; no hidden world kind.
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const cue=o=>o?.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
