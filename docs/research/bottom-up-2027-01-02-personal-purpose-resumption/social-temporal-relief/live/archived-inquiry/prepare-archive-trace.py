"""Extract minimal native traces from exact streamed top-level JSON arrays.
Full input hash is preserved; private receipts are separate labeled audit.
No parsing of unrelated enormous arrays or memory/cpu-dependent filtering.
"""
import sys, json, re, hashlib, gzip
src,dst=sys.argv[1:3]
wanted={'hypothesisArchiveRecords','archivedReliefOffers','archivedReliefDecisions','archivedReliefArm','socialReliefWitnesses','socialReliefTraining','socialReliefOffers','socialReliefSkipped','contrastObservations','contrastCalibrations','expressionObservations','expressionCalibrations','expressionWitnesses','appraisalEvents','bodySamples','temporalCareArm','temporalCareOffers','temporalCareDecisions','delayTraining','delayQueries','delaySkipped','personalArm','personalEvents','personalOffers','personalDecisions','resumeArm','resumeEvents','resumeOffers','resumeDecisions','moves','chainReceipts','authenticBodyFeedback','proofDiagnostics','custodyApproachOffers','custodyApproachDecisions','selfCustodyFrames','custodyRelationLive','custodyRelationOffers','custodyRelationDecisions','contacts','menus','menuBodies','detailOffers','socialAccessOffers','socialAccessDecisions','socialAccessLive','heldHandlingFrames','peerResourceLive','socialResourceOffers','socialResourceDecisions','frames','rows','availabilityEvents','metabolicReceipts','digestiveTransfers','availabilityQueries','decisions','goalSnapshots','site','seconds','final'}
# The native writeLargeJson writes each array entry at exactly four spaces.
out={k:[] for k in wanted}; key=None; buf=None; H=hashlib.sha256()
with open(src,'rb') as f:
 for line in f:
  H.update(line)
  m=re.match(rb'  "([^"]+)": (.*)',line)
  if m and buf is None:
   key=m[1].decode()
   if key not in wanted: key=None; continue
   if m[2]==b'[': continue
   if m[2]==b'{': buf=[line.split(b': ',1)[1]];continue
   out[key]=json.loads(m[2].rstrip(b','));key=None;continue
  if key is None: continue
  if buf is None:
   if line.startswith(b'  ]'): key=None;continue
   if not line.startswith(b'    {'): raise ValueError((key,line[:90]))
   buf=[line]
   continue
  buf.append(line)
  if (key!='site' and line.startswith(b'    }')) or (key=='site' and line.startswith(b'  }')):
   x=json.loads(b''.join(buf).strip().rstrip(b','));buf=None
   if key=='site':out[key]=x;key=None;continue
   if key=='moves':
    x={k:x[k] for k in ('entry','choice','begin','dispatch','endTick','end','completion','outcome') if k in x}
    if 'entry' in x:x['entry']={k:x['entry'][k] for k in ('t','at','view','trace') if k in x['entry']}
   if key=='frames':
    ids=[o['id'] for o in x['objects']]
    x={k:x[k] for k in ('t','actor','epoch','scene','at','position','awake','peer','grips')}
    x['objectIds']=ids
   if key=='menus':
    x={k:x[k] for k in ('t','at','view','trace','actual','actualMatch','need') if k in x}
   if key=='goalSnapshots':
    x={k:x[k] for k in ('t','actor','epoch','scene','at','phase','action','need','body','inventory','technique','receipt') if k in x}
   if key=='availabilityQueries':
    x={k:x[k] for k in ('t','actor','query','offer','result') if k in x}
   if key=='metabolicReceipts':
    x={k:x[k] for k in ('t','actor','event','request','receipt')}
   if key=='bodySamples':
    x={k:x[k] for k in ('t','actor','epoch','lifecycle','body','physiology','position')}
    x['physiology']={k:x['physiology'][k] for k in ('availableEnergyKcal','storedEnergyKcal','waterDeficitMl','health','condition','stamina','fatigue','satietyHours') if k in x['physiology']}
   if key=='final':
    x={k:x[k] for k in ('id','epoch','elapsed','physiology')}
   out[key].append(x)
assert buf is None and out['frames'] and out['heldHandlingFrames'] and out['rows'], (key, len(out['frames']))
out['rawSha256']=H.hexdigest()
with gzip.open(dst,'wt') as f:json.dump(out,f,separators=(',',':'))
