import {useCallback,useEffect,useRef,useState} from 'react';
import {supabase} from '@/lib/supabase';
import {download} from '@/lib/downloads';
import {csvExport} from '@/lib/adminWorkbench';
type Row=Record<string,unknown>;
type Report={runs:Row[];lifecycle:Record<string,number>;rows:Row[];daily:{day:string;total:number}[];metrics:Record<string,number>;groups:number;retailers:string[];audit:Row[];sources:Row[];enabled:boolean;events_today:number;daily_cap:number;generated_at:string};
const day=(offset=0)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(Date.now()+offset*86400000));
const text=(v:unknown)=>String(v??'');
const label=(v:string)=>v.replace(/_/g,' ');
const events=['page_view','section_view','product_view','outbound_click','impression','save','list','compare','feature','search','zero_results'];
export default function AdminActivity({refreshKey=0}:{refreshKey?:number}){
 const [loadedKey,setLoadedKey]=useState(''),[retailers,setRetailers]=useState<string[]>([]);
 const [from,setFrom]=useState(day(-6)),[to,setTo]=useState(day()),[store,setStore]=useState(''),[event,setEvent]=useState(''),[data,setReport]=useState<Report|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const filtersKey=JSON.stringify([from,to,store,event]);
 const report=loadedKey===filtersKey?data:null;
 const sequence=useRef(0);
 const valid=Boolean(from&&to&&from<=to&&from>=day(-90)&&to<=day());
 const load=useCallback(async()=>{
  const ticket=++sequence.current;if(!valid){setReport(null);setError('Choose a valid range within the last 90 days.');return;}
  setBusy(true);setError('');
  try{const r=await supabase.rpc('admin_activity_report',{p_from:from,p_to:to,p_store:store,p_event:event}).abortSignal(AbortSignal.timeout(15000));if(r.error)throw r.error;if(ticket===sequence.current){setReport(r.data as Report);setLoadedKey(filtersKey);const next=r.data as Report;setRetailers(previous=>Array.from(new Set([...previous,...next.retailers,...next.sources.map(s=>text(s.retailer))])).sort());}}
  catch{if(ticket===sequence.current){setReport(null);setError('Activity could not be loaded. Check your admin MFA session and retry.');}}
  finally{if(ticket===sequence.current)setBusy(false);}
 },[from,to,store,event,valid,filtersKey]);
 useEffect(()=>{const state=sequence;const timer=setTimeout(()=>{if(!document.hidden)void load();},250);const tick=setInterval(()=>{if(!document.hidden)void load();},60000);const visible=()=>{if(!document.hidden)void load();};document.addEventListener('visibilitychange',visible);return()=>{clearTimeout(timer);clearInterval(tick);document.removeEventListener('visibilitychange',visible);state.current++;};},[load,refreshKey]);
 const maximum=Math.max(1,...(report?.daily.map(r=>Number(r.total))||[]));
 return <section className="admin-activity" aria-label="Activity tracker"><h4>Activity tracker</h4><p>Consent-based event counts · Sydney dates · 90-day retention. These counts do not identify unique visitors or purchases.</p>
 <div className="activity-controls"><label>From<input type="date" min={day(-90)} max={to||day()} value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To<input type="date" min={from||day(-90)} max={day()} value={to} onChange={e=>setTo(e.target.value)}/></label><label>Retailer<select value={store} onChange={e=>setStore(e.target.value)}><option value="">All retailers</option>{Array.from(new Set([...retailers,store].filter(Boolean))).map(s=><option key={s}>{s}</option>)}</select></label><label>Event<select value={event} onChange={e=>setEvent(e.target.value)}><option value="">All events</option>{events.map(e=><option key={e} value={e}>{label(e)}</option>)}</select></label><button disabled={busy||!valid} onClick={()=>void load()}>Refresh activity</button></div>
 {busy&&<p role="status">Loading activity…</p>}{error&&<p role="alert">{error}</p>}
 {report&&<><p role="status">Analytics {report.enabled?'enabled':'paused'} · {report.events_today.toLocaleString()} / {report.daily_cap.toLocaleString()} accepted events today across the site. Updated {new Date(report.generated_at).toLocaleString('en-AU',{timeZone:'Australia/Sydney'})} Sydney.</p><p>Refreshes every minute while this tab is visible. Opt-outs, privacy signals, blockers and collection limits reduce coverage. No raw search terms, names, emails, IPs or visitor histories are collected.</p>
 <dl className="activity-metrics">{Object.entries(report.metrics).map(([key,value])=><div key={key}><dt>{label(key)}</dt><dd>{Number(value).toLocaleString()}</dd></div>)}</dl>
 {!report.rows.length&&<p>No recorded activity matches these filters. Historical clicks cannot be reconstructed.</p>}
 <h5>Daily activity</h5><ul className="activity-trend">{report.daily.map(d=><li key={d.day}><span>{d.day}</span><meter min={0} max={maximum} value={Number(d.total)} aria-label={`Events on ${d.day}`}/><strong>{Number(d.total).toLocaleString()}</strong></li>)}</ul>
 <h5>Products, pages and features</h5><p>Ranked event totals. Searches are counted without recording search text. Category filters and zero-result counts show selected categories only when recorded.</p><div className="activity-table" role="region" aria-label="Activity results" tabIndex={0}><table><caption>{report.rows.length} of {report.groups} grouped results · highest counts first</caption><thead><tr><th scope="col">Event</th><th scope="col">Product / page / feature</th><th scope="col">Retailer</th><th scope="col">Category</th><th scope="col">Count</th></tr></thead><tbody>{report.rows.map((r,i)=><tr key={i}><td>{label(text(r.event))}</td><td>{text(r.title)||text(r.entity)}</td><td>{text(r.store)||'Site-wide'}</td><td>{text(r.category)||'—'}</td><td>{Number(r.total).toLocaleString()}</td></tr>)}</tbody></table></div>
 {report.groups>report.rows.length&&<p role="status">Results capped at 2,000 groups. Narrow the date, retailer or event filter to export more detail. Daily and metric totals include all matching groups.</p>}
 <button disabled={!report.rows.length||busy} onClick={()=>download(`savehalf-activity-${from}-${to}.csv`,csvExport(report.rows.map(r=>({from,to,...r}))),'text/csv;charset=utf-8')}>Export filtered activity CSV</button>
 <h5>Collection health now</h5><p>Latest saved status per source; this is a current snapshot, not a history of collection runs. Event filters and date range apply to shopper activity; retailer also filters this snapshot.</p><div className="activity-table" role="region" aria-label="Source health results" tabIndex={0}><table><thead><tr><th scope="col">Retailer</th><th scope="col">Control</th><th scope="col">Latest status</th><th scope="col">Last success</th><th scope="col">Saved</th></tr></thead><tbody>{report.sources.map(r=><tr key={text(r.retailer)}><td>{text(r.retailer)}</td><td>{r.paused?'Paused':'Allowed'}</td><td>{text(r.status)||'No recorded run'}</td><td>{text(r.last_success_at)||'None recorded'}</td><td>{text(r.saved)||'0'}</td></tr>)}</tbody></table></div>
 <h5>Collection timeline</h5><p>Latest 50 recorded runs in the selected date range and retailer. Detailed run retention is 14 days and up to 30 rows per retailer; missing runs cannot be reconstructed.</p><ul>{report.runs?.map(r=><li key={text(r.id)}>{text(r.at)} · {text(r.store)} · {text(r.status)} · {text(r.rows)} saved · {text(r.requests)} requests</li>)}</ul>{!report.runs?.length&&<p>No recorded collection runs in this range.</p>}
 <h5>Catalogue lifecycle now</h5><p>Current retained product records, filtered by retailer. Counts follow published start, expiry, active status and public eligibility. Date and event filters do not change this snapshot. Separate catalogue advertisements and provider feeds are excluded.</p><dl className="activity-metrics">{Object.entries(report.lifecycle||{}).map(([state,total])=><div key={state}><dt>{state}</dt><dd>{Number(total).toLocaleString()}</dd></div>)}</dl>
 <h5>Recent admin changes</h5><p>Latest 50 changes in the selected date range across all retailers and events. Acting admin identities are omitted.</p>{!report.audit.length&&<p>No recorded admin changes in this range.</p>}<ul>{report.audit.map(r=><li key={text(r.id)}>{text(r.created_at)} · {label(text(r.action))} · {text(r.target)}</li>)}</ul></>}
 </section>;
}
