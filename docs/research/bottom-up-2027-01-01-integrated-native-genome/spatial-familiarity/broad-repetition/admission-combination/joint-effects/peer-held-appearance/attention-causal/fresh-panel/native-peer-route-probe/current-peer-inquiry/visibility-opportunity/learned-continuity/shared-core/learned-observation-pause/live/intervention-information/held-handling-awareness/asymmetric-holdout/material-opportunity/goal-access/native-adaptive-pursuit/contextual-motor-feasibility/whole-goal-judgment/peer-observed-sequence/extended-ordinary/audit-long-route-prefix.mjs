import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
const second=JSON.parse(fs.readFileSync(process.argv[2])),prior=JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[3]))),cut=54000,expected=prior.offerProofs.filter(x=>x.t<cut),actual=second.routeOffers.filter(x=>x.t<cut);a.equal(second.site.ecologySeed,prior.seed);a.equal(expected.length,actual.length);let checks=0;
for(let i=0;i<expected.length;i++){for(const k of ['t','actor','query','result','selected','prospective','body','withheld']){a.deepEqual(expected[i][k],actual[i][k],k);checks++;}}
const r={site:second.site.ecologySeed,exactRouteMenus:expected.length,checks};fs.writeFileSync(process.argv[4],JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r));
