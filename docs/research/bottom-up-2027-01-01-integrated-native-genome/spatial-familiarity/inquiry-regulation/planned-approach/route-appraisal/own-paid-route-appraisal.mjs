// Domain-neutral trusted endpoint adapter for the inherited functional
// control-discrepancy signal. Host supplies actually experienced distance
// before/after paid action and an attested incomplete control outcome.
// No emotion claim, reward, navigation, or decision authority.
const K=['actor','session','epoch','scene'],valid=s=>s&&['actor','session','scene'].every(k=>typeof s[k]==='string'&&s[k])&&Number.isSafeInteger(s.epoch)&&s.epoch>=0;
export function ownPaidRouteAppraisal(scope,evidence,attest){
 if(!valid(scope)||typeof attest!=='function')return null;
 const r=attest(scope,evidence);
 if(!r||!K.every(k=>r[k]===scope[k])||!Number.isSafeInteger(r.event)||r.event<0||!Number.isFinite(r.startedAt)||!Number.isFinite(r.endedAt)||r.startedAt>=r.endedAt||!Number.isFinite(r.paid)||r.paid<=0||r.paid>r.endedAt-r.startedAt+1e-6||r.result!=='control-not-achieved'||!Number.isFinite(r.before)||r.before<=0||!Number.isFinite(r.after)||r.after<0)return null;
 return {...scope,identity:'own-paid-control:'+r.event,channel:'controlDiscrepancy',at:r.endedAt,strength:Math.max(0,Math.min(1,r.after/r.before))};
}
