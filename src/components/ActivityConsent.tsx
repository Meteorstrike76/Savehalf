import {useEffect,useState} from 'react';
import {ShieldCheck} from 'lucide-react';
import {activityConsent,setActivityConsent} from '@/lib/siteEvents';
export default function ActivityConsent(){
 const [enabled,setEnabled]=useState(activityConsent);
 const blocked=navigator.doNotTrack==='1'||(navigator as Navigator&{globalPrivacyControl?:boolean}).globalPrivacyControl===true;
 useEffect(()=>{const update=()=>setEnabled(activityConsent());window.addEventListener('storage',update);window.addEventListener('savehalf-activity-consent',update);return()=>{window.removeEventListener('storage',update);window.removeEventListener('savehalf-activity-consent',update);};},[]);
 return <div className="activity-consent"><ShieldCheck size={20} aria-hidden="true"/><div><label><input type="checkbox" checked={enabled} disabled={blocked} onChange={e=>{setActivityConsent(e.target.checked);setEnabled(e.target.checked);}}/><span>Share anonymous activity</span><small>{blocked?'Blocked by browser privacy settings':enabled?'On':'Off · optional'}</small></label><p>Help improve SaveHalf with anonymous page, product and catalogue interaction counts. No account IDs, raw searches or personal browsing histories. Off by default; change this any time.</p>{blocked&&<p>Do Not Track or Global Privacy Control prevents activity collection, even if you previously opted in.</p>}</div></div>;
}
