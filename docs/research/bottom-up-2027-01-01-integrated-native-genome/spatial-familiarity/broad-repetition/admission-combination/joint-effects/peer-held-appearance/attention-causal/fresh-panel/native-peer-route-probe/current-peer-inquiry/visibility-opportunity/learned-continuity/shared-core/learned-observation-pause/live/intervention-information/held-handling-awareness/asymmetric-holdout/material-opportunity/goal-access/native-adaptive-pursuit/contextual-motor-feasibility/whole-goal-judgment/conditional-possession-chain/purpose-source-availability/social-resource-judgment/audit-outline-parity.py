"""Independently compare all raw stream hashes, excluding the one new outline
field in the dedicated heldHandlingFrames trace only. No semantic fields,
choice, result, or private memory are excluded.
"""
import json,sys,hashlib,re
def hashes(file):
 hs={}; current=None; counts={'outlineRadius':0}
 with open(file,'rb') as f:
  for line in f:
   m=re.match(rb'  "([^"]+)": ',line)
   if m:
    current=m[1].decode();hs[current]=hashlib.sha256()
   if current is None:continue
   if current=='heldHandlingFrames' and b'"outlineRadius"' in line:
    # Host appends outline last after position object; raw previous line
    # ends with comma instead of brace. Use per-record JSON normalization
    # separately below rather than hashing this field as byte comparison.
    counts['outlineRadius']+=1
   hs[current].update(line)
 # Stable per-item normalization removes only newly added outlineRadius.
 current=None; buf=None; normalized=hashlib.sha256(); n=0; seen=[]
 with open(file,'rb') as f:
  for line in f:
   m=re.match(rb'  "([^"]+)": ',line)
   if m and buf is None:
    current=m[1].decode()=='heldHandlingFrames';continue
   if not current:continue
   if buf is None:
    if line.startswith(b'  ]'):break
    if not line.startswith(b'    {'):raise ValueError(line[:100])
    buf=[line];continue
   buf.append(line)
   if line.startswith(b'    }'):
    x=json.loads(b''.join(buf).strip().rstrip(b','));buf=None
    for k in ['own','peer']:
     p=x[k].get('item')
     if p and 'outlineRadius' in p:
      v=p.pop('outlineRadius')
      assert isinstance(v,int) and 1<=v<=12;seen.append((k,v))
    normalized.update(json.dumps(x,separators=(',',':'),sort_keys=True).encode()+b'\n');n+=1
 return {k:v.hexdigest() for k,v in hs.items()},normalized.hexdigest(),n,counts,seen
def normalize_final(file):
 import uuid
 with open(file,'rb') as f:
  buf=None
  for line in f:
   if buf is None:
    if line.startswith(b'  "final": '):buf=[line.split(b': ',1)[1]]
    continue
   buf.append(line)
   if line.startswith(b'  ]'):
    xs=json.loads(b''.join(buf).strip().rstrip(b','));break
  else:raise ValueError('missing final')
 ids={x['discovery']['changeMemory']['worldId'] for x in xs}
 assert len(ids)==1
 worldId=next(iter(ids));assert str(uuid.UUID(worldId))==worldId
 for x in xs:
  x['discovery']['changeMemory']['worldId']='run-local-world-id'
 return hashlib.sha256(json.dumps(xs,separators=(',',':'),sort_keys=True).encode()).hexdigest(),worldId
if __name__=='__main__':
 a,ax,an,ac,asize=hashes(sys.argv[1]);b,bx,bn,bc,bsize=hashes(sys.argv[2])
 assert set(a)==set(b)
 different=[k for k in a if a[k]!=b[k]]
 assert set(different)<= {'heldHandlingFrames','final'} and 'heldHandlingFrames' in different,different
 af,aw=normalize_final(sys.argv[1]);bf,bw=normalize_final(sys.argv[2]);assert af==bf,'non-world-id final difference'
 assert ax==bx and an==bn
 assert len(asize)>0 and len(bsize)==0
 assert ac['outlineRadius']==len(asize) and bc['outlineRadius']==0
 out={'exactTopLevelFields':len(a)-len(different),'normalizedFinalWorldIdentityOnly':af,'validRunLocalWorldIds':[aw,bw],'rawDifferentFields':different,'differenceOnly':'heldHandlingFrames.item.outlineRadius','normalizedHeldFrames':an,'normalizedHeldHash':ax,'visibleOutlineCount':ac['outlineRadius'],'withheldOutlineCount':bc['outlineRadius'],'ownOutlineCount':sum(k=='own' for k,v in asize),'peerOutlineCount':sum(k=='peer' for k,v in asize),'radii':sorted({v for k,v in asize}),'fieldHashes':a,'controlFieldHashes':b}
 open(sys.argv[3],'w').write(json.dumps(out,indent=2)+'\n');print(json.dumps({k:v for k,v in out.items() if not k.endswith('Hashes')}))
