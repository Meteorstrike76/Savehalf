import {useEffect,useState} from 'react';
import {ShieldCheck} from 'lucide-react';
import {activityChoice,activityConsent,activityPageAllowed,setActivityConsent} from '@/lib/siteEvents';
export default function ActivityConsent(){
 const [enabled,setEnabled]=useState(activityConsent);
 const blocked=navigator.doNotTrack==='1'||(navigator as Navigator&{globalPrivacyControl?:boolean}).globalPrivacyControl===true;
 useEffect(()=>{const update=()=>setEnabled(activityConsent());window.addEventListener('storage',update);window.addEventListener('savehalf-activity-consent',update);return()=>{window.removeEventListener('storage',update);window.removeEventListener('savehalf-activity-consent',update);};},[]);
 return <div className="activity-consent"><ShieldCheck size={20} aria-hidden="true"/><div><label><input type="checkbox" checked={enabled} disabled={blocked} onChange={e=>{setActivityConsent(e.target.checked);setEnabled(e.target.checked);}}/><span>Share anonymous activity</span><small>{blocked?'Blocked by browser privacy settings':enabled?'On':'Off · optional'}</small></label><p>Help improve SaveHalf with anonymous page, product and catalogue interaction counts. No account IDs, raw searches or personal browsing histories. Off by default; change this any time.</p>{blocked&&<p>Do Not Track or Global Privacy Control prevents activity collection, even if you previously opted in.</p>}</div></div>;
}

export function ActivityConsentPrompt(){
 const [choice,setChoice]=useState(activityChoice);
 useEffect(()=>{const update=()=>setChoice(activityChoice());window.addEventListener('storage',update);window.addEventListener('savehalf-activity-consent',update);return()=>{window.removeEventListener('storage',update);window.removeEventListener('savehalf-activity-consent',update);};},[]);
 if(choice!=='unset'||!activityPageAllowed())return null;
 return <aside className="activity-consent-prompt" aria-label="Optional anonymous activity">
  <div><strong>Help improve SaveHalf</strong><p>Share anonymous counts of page visits and deal clicks? Off unless you choose to share. Change it in the footer anytime.</p></div>
  <div className="activity-consent-actions">
   <button type="button" onClick={()=>{setActivityConsent(true);setChoice('yes');}}>Share anonymous counts</button>
   <button type="button" onClick={()=>{setActivityConsent(false);setChoice('no');}}>No thanks</button>
  </div>
 </aside>;
}
