// JSON formatting only: remove whitespace outside quoted strings without
// creating a full V8 string. Exact data remains unchanged.
import fs from 'node:fs';const input=fs.createReadStream(process.argv[2]),out=fs.createWriteStream(process.argv[3]);let quoted=false,escaped=false;
for await(const chunk of input){const dst=Buffer.allocUnsafe(chunk.length);let n=0;for(const c of chunk){if(quoted){dst[n++]=c;if(escaped)escaped=false;else if(c===92)escaped=true;else if(c===34)quoted=false;}else{if(c===34){quoted=true;dst[n++]=c;}else if(c!==32&&c!==9&&c!==10&&c!==13)dst[n++]=c;}}if(n&&!out.write(dst.subarray(0,n)))await new Promise(r=>out.once('drain',r));}if(quoted||escaped)throw Error('incomplete JSON string');await new Promise((r,j)=>out.end(r));
