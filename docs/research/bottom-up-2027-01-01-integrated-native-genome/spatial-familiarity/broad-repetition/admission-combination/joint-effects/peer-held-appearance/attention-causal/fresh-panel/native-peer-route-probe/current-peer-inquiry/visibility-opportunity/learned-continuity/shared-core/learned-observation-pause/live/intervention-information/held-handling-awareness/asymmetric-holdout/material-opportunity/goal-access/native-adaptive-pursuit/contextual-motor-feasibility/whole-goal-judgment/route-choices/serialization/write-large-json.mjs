// Preserve exact JSON data without constructing one V8 string beyond
// its maximum length. Stream each independent top-level array item.
import {openSync,writeSync,closeSync} from 'node:fs';
export function writeLargeJson(file,object){const fd=openSync(file,'w');const put=x=>writeSync(fd,x);const indent=(v,n)=>JSON.stringify(v,null,2).replace(/\n/g,'\n'+' '.repeat(n));try{
 const keys=Object.keys(object);put('{\n');for(const [i,k] of keys.entries()){
 const v=object[k];if(v===undefined)continue;put('  '+JSON.stringify(k)+': ');
 if(Array.isArray(v)){put('[\n');for(const [j,x] of v.entries())put('    '+indent(x,4)+(j+1===v.length?'\n':',\n'));put('  ]');}
 else put(indent(v,2));
 put(i+1===keys.length?'\n':',\n');
 }put('}\n');
}finally{closeSync(fd);}}
