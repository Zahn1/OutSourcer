import { useState, useCallback } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useWallet } from '../hooks/useWallet';

const API = 'http://localhost:8000';
const C = { bg:'#080808', bg2:'#0f0f0f', bg3:'#161616', amber:'#f59e0b', green:'#22c55e', red:'#ef4444', blue:'#60a5fa', border:'rgba(245,158,11,0.15)', border2:'rgba(255,255,255,0.06)', text:'#e5e5e5', muted:'rgba(229,229,229,0.4)', mono:'"JetBrains Mono","Fira Code","Courier New",monospace' };

export default function SupervisorDashboard() {
  const { user, logout } = useAuth();
  const wallet = useWallet();
  const [view, setView] = useState('setup');
  const nav = [{ id:'setup', label:'JOB_SETUP' }, { id:'review', label:'REVIEW_SUB' }, { id:'health', label:'SYS_STATUS' }];

  return (
    <div style={{ minHeight:'100vh', background:C.bg, color:C.text, display:'flex', fontFamily:C.mono }}>
      <div style={{ width:220, flexShrink:0, background:C.bg2, borderRight:`1px solid ${C.border}`, display:'flex', flexDirection:'column', padding:'20px 0', position:'sticky', top:0, height:'100vh' }}>
        <div style={{ padding:'0 20px 20px', borderBottom:`1px solid ${C.border2}` }}>
          <div style={{ color:C.amber, fontSize:11, letterSpacing:'.12em', marginBottom:6 }}>◈ OUTSOURCER</div>
          <div style={{ color:'#fff', fontSize:13, fontWeight:700 }}>BlockSupervisor</div>
          <div style={{ color:C.muted, fontSize:10, marginTop:3 }}>AI Authenticity Engine v1.0</div>
        </div>
        <div style={{ padding:'16px 20px', borderBottom:`1px solid ${C.border2}`, display:'flex', gap:10, alignItems:'center' }}>
          <img src={user?.photoURL} alt="" style={{ width:32, height:32, borderRadius:'50%', border:`1px solid ${C.border}` }} />
          <div><div style={{ fontSize:11, color:C.text }}>{user?.displayName?.split(' ')[0]}</div><div style={{ fontSize:9, color:C.muted }}>{wallet.shortAccount||'no wallet'}</div></div>
        </div>
        <div style={{ padding:'16px 12px', flex:1 }}>
          {nav.map(n => (
            <button key={n.id} onClick={() => setView(n.id)} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', width:'100%', padding:'9px 10px', borderRadius:4, marginBottom:2, cursor:'pointer', fontSize:11, letterSpacing:'.08em', background:view===n.id?'rgba(245,158,11,0.08)':'transparent', color:view===n.id?C.amber:C.muted, border:view===n.id?`1px solid ${C.border}`:'1px solid transparent' }}>
              {n.label}{view===n.id && <span style={{ color:C.amber }}>▶</span>}
            </button>
          ))}
        </div>
        <ApiPing />
        <button onClick={logout} style={{ margin:12, padding:8, borderRadius:4, fontSize:10, background:'transparent', color:'rgba(255,255,255,0.2)', border:`1px solid ${C.border2}`, cursor:'pointer', letterSpacing:'.08em' }}>⏻ DISCONNECT</button>
      </div>
      <div style={{ flex:1, overflowY:'auto' }}>
        {view==='setup'  && <JobSetupPanel />}
        {view==='review' && <ReviewPanel />}
        {view==='health' && <HealthPanel />}
      </div>
    </div>
  );
}

function JobSetupPanel() {
  const [desc,setDesc]=useState(''); const [result,setResult]=useState(null); const [loading,setLoading]=useState(false); const [err,setErr]=useState(null);
  const run = async () => {
    if (!desc.trim()) return; setLoading(true); setErr(null); setResult(null);
    try { const res=await fetch(`${API}/setup-job`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({job_description:desc})}); if(!res.ok) throw new Error(await res.text()); setResult(await res.json()); }
    catch(e){setErr(e.message);} finally{setLoading(false);}
  };
  return (
    <div style={{ padding:32, maxWidth:900 }}>
      <Hdr title="JOB_SETUP_MODE" sub="Paste a job description → BlockSupervisor generates roles, tasks & criteria" />
      <Lbl>$ job_description</Lbl>
      <textarea value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Describe the job in plain English…" style={{ width:'100%', minHeight:160, padding:'14px 16px', background:C.bg3, border:`1px solid ${C.border}`, borderRadius:4, color:C.text, fontSize:13, fontFamily:C.mono, resize:'vertical', outline:'none', boxSizing:'border-box', marginBottom:14 }} />
      <RunBtn onClick={run} loading={loading} label="ANALYZE_JOB" />
      {err && <Err msg={err} />}
      {result && (
        <div style={{ marginTop:28 }}>
          <SL>▸ ANALYSIS OUTPUT</SL>
          <Card><Row l="JOB_TITLE" v={result.job_title} a /><Row l="SUMMARY" v={result.summary} /><Row l="EST_HOURS" v={result.estimated_total_hours??'—'} /><Row l="RECOMMENDED_ETH" v={result.recommended_payment_eth?`${result.recommended_payment_eth} ETH`:'—'} /></Card>
          {result.roles?.length>0 && <><SL>▸ ROLES</SL>{result.roles.map((r,i)=><Card key={i}><Row l="ROLE" v={r.role_name} a /><Row l="SKILLS" v={r.required_skills?.join(', ')} />{r.responsibilities?.map((x,j)=><div key={j} style={{ fontSize:12, color:C.muted, padding:'3px 0 3px 14px', borderLeft:`2px solid ${C.border}` }}>• {x}</div>)}</Card>)}</>}
          {result.tasks?.length>0 && <><SL>▸ TASKS & CRITERIA</SL>{result.tasks.map((t,i)=><Card key={i}><Row l={t.task_id} v={t.task_name} a /><Row l="DESC" v={t.description} /><div style={{ marginTop:8 }}><div style={{ fontSize:10, color:C.amber, letterSpacing:'.08em', marginBottom:6 }}>COMPLETION_CRITERIA</div>{t.completion_criteria?.map((c,j)=><div key={j} style={{ fontSize:12, color:C.text, padding:'4px 0 4px 14px', borderLeft:'2px solid rgba(245,158,11,0.3)' }}>✓ {c}</div>)}</div></Card>)}</>}
          {result.success_criteria?.length>0 && <><SL>▸ SUCCESS_CRITERIA</SL><Card>{result.success_criteria.map((s,i)=><div key={i} style={{ fontSize:12, color:C.green, padding:'5px 0', display:'flex', gap:8 }}><span style={{ flexShrink:0 }}>◈</span>{s}</div>)}</Card></>}
          {result.risk_flags?.length>0 && <><SL>▸ RISK_FLAGS</SL><Card>{result.risk_flags.map((f,i)=><div key={i} style={{ fontSize:12, color:C.red, padding:'5px 0', display:'flex', gap:8 }}><span>⚠</span>{f}</div>)}</Card></>}
        </div>
      )}
    </div>
  );
}

function ReviewPanel() {
  const [form,setForm]=useState({jobRef:'',reportText:'',contractAddress:'',txHash:'',chain:'localhost'}); const [files,setFiles]=useState([]); const [verdict,setVerdict]=useState(null); const [loading,setLoading]=useState(false); const [err,setErr]=useState(null);
  const run = async () => {
    if (!form.jobRef||!form.reportText){setErr('Job reference and report text required.');return;} setLoading(true);setErr(null);setVerdict(null);
    const fd=new FormData(); fd.append('job_reference',form.jobRef); fd.append('report_text',form.reportText); fd.append('contract_address',form.contractAddress); fd.append('transaction_hash',form.txHash); fd.append('chain',form.chain); files.forEach(f=>fd.append('files',f));
    try { const res=await fetch(`${API}/review-submission`,{method:'POST',body:fd}); if(!res.ok) throw new Error(await res.text()); setVerdict(await res.json()); }
    catch(e){setErr(e.message);} finally{setLoading(false);}
  };
  return (
    <div style={{ padding:32, maxWidth:900 }}>
      <Hdr title="REVIEW_SUBMISSION_MODE" sub="Submit work for AI authenticity analysis — structured verdict output" />
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:14 }}>
        <IF label="JOB_REFERENCE" placeholder="JOB-001" v={form.jobRef} s={v=>setForm(f=>({...f,jobRef:v}))} />
        <IF label="CHAIN" placeholder="localhost / sepolia / mainnet" v={form.chain} s={v=>setForm(f=>({...f,chain:v}))} />
        <IF label="CONTRACT_ADDRESS" placeholder="0x…" v={form.contractAddress} s={v=>setForm(f=>({...f,contractAddress:v}))} />
        <IF label="TX_HASH" placeholder="0x…" v={form.txHash} s={v=>setForm(f=>({...f,txHash:v}))} />
      </div>
      <Lbl>$ final_report_text</Lbl>
      <textarea value={form.reportText} onChange={e=>setForm(f=>({...f,reportText:e.target.value}))} placeholder="Paste the worker's final report…" style={{ width:'100%', minHeight:110, padding:'12px 14px', background:C.bg3, border:`1px solid ${C.border}`, borderRadius:4, color:C.text, fontSize:12, fontFamily:C.mono, resize:'vertical', outline:'none', boxSizing:'border-box', marginBottom:14 }} />
      <Lbl>$ attach_files</Lbl>
      <label style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 16px', background:C.bg3, border:`1px dashed ${C.border}`, borderRadius:4, cursor:'pointer', fontSize:12, color:C.muted, marginBottom:files.length?8:16 }}>
        <span style={{ color:C.amber }}>⊕</span>{files.length>0?`${files.length} file(s) selected`:'Click to attach code, docs, screenshots, video…'}
        <input type="file" multiple style={{ display:'none' }} onChange={e=>setFiles(Array.from(e.target.files))} />
      </label>
      {files.length>0 && <div style={{ marginBottom:16 }}>{files.map((f,i)=><div key={i} style={{ fontSize:11, color:C.muted, padding:'4px 10px', background:'rgba(255,255,255,0.02)', borderRadius:3, display:'flex', justifyContent:'space-between', marginBottom:3 }}><span>📄 {f.name}</span><span>{(f.size/1024).toFixed(1)}kb</span></div>)}</div>}
      <RunBtn onClick={run} loading={loading} label="RUN_ANALYSIS" />
      {err && <Err msg={err} />}
      {verdict && <VerdictDisplay verdict={verdict} />}
    </div>
  );
}

function VerdictDisplay({ verdict }) {
  const rc = { 'Approved':C.green, 'Needs Revision':C.amber, 'Rejected':C.red }[verdict.recommendation]||C.muted;
  const sc = verdict.authenticity_score>=80?C.green:verdict.authenticity_score>=50?C.amber:C.red;
  return (
    <div style={{ marginTop:28 }}>
      <SL>▸ VERDICT OUTPUT</SL>
      <div style={{ background:C.bg3, border:`1px solid ${rc}33`, borderRadius:6, padding:24, marginBottom:14, display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:16 }}>
        <div><div style={{ fontSize:10, color:C.muted, letterSpacing:'.1em', marginBottom:6 }}>RECOMMENDATION</div><div style={{ fontSize:22, fontWeight:700, color:rc }}>{verdict.recommendation}</div></div>
        <div style={{ textAlign:'right' }}><div style={{ fontSize:10, color:C.muted, letterSpacing:'.1em', marginBottom:6 }}>AUTHENTICITY_SCORE</div><div style={{ fontSize:42, fontWeight:900, color:sc, lineHeight:1 }}>{verdict.authenticity_score}<span style={{ fontSize:16, color:C.muted }}>/100</span></div></div>
      </div>
      <Card><Row l="SUMMARY" v={verdict.summary} /><Row l="JOB_REF" v={verdict.job_reference} /><Row l="REVIEWED_AT" v={verdict.reviewed_at} /></Card>
      {verdict.criterion_results?.length>0 && <><SL>▸ CRITERION_RESULTS</SL>{verdict.criterion_results.map((c,i)=><div key={i} style={{ background:C.bg3, border:`1px solid ${c.passed?'rgba(34,197,94,0.2)':'rgba(239,68,68,0.2)'}`, borderRadius:4, padding:'14px 16px', marginBottom:8 }}><div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}><div style={{ fontSize:12, fontWeight:700, color:C.text }}>{c.criterion}</div><span style={{ fontSize:10, padding:'2px 10px', borderRadius:20, fontWeight:700, background:c.passed?'rgba(34,197,94,0.1)':'rgba(239,68,68,0.1)', color:c.passed?C.green:C.red, border:`1px solid ${c.passed?'rgba(34,197,94,0.3)':'rgba(239,68,68,0.3)'}` }}>{c.passed?'PASS':'FAIL'}</span></div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>EVIDENCE: {c.evidence}</div>{c.notes&&<div style={{ fontSize:11, color:'rgba(255,255,255,0.3)' }}>NOTES: {c.notes}</div>}</div>)}</>}
      {verdict.security_findings?.length>0 && <><SL>▸ SECURITY_FINDINGS</SL><Card>{verdict.security_findings.map((s,i)=><div key={i} style={{ fontSize:12, color:C.red, padding:'4px 0', display:'flex', gap:8 }}><span style={{ flexShrink:0 }}>⚠</span>{s}</div>)}</Card></>}
      {verdict.code_quality_notes?.length>0 && <><SL>▸ CODE_QUALITY_NOTES</SL><Card>{verdict.code_quality_notes.map((n,i)=><div key={i} style={{ fontSize:12, color:C.blue, padding:'4px 0', display:'flex', gap:8 }}><span style={{ flexShrink:0 }}>◉</span>{n}</div>)}</Card></>}
      <SL>▸ FEEDBACK_FOR_WORKER</SL><Card><div style={{ fontSize:13, color:C.text, lineHeight:1.7 }}>{verdict.feedback_for_worker}</div></Card>
      {verdict.required_fixes?.length>0 && <><SL>▸ REQUIRED_FIXES</SL><Card>{verdict.required_fixes.map((f,i)=><div key={i} style={{ fontSize:12, color:C.amber, padding:'4px 0', display:'flex', gap:8 }}><span style={{ flexShrink:0 }}>→</span>{f}</div>)}</Card></>}
    </div>
  );
}

function HealthPanel() {
  const [data,setData]=useState(null); const [loading,setLoading]=useState(false);
  const check=useCallback(async()=>{setLoading(true);try{const res=await fetch(`${API}/health`);setData(await res.json());}catch{setData({error:'Agent offline — run: python supervisor_ai.py'});}finally{setLoading(false);}}, []);
  return <div style={{ padding:32, maxWidth:600 }}><Hdr title="SYS_STATUS" sub="BlockSupervisor agent health check" /><RunBtn onClick={check} loading={loading} label="PING_AGENT" />{data&&<><div style={{ marginTop:20 }}><SL>▸ AGENT_RESPONSE</SL><Card>{Object.entries(data).map(([k,v])=><Row key={k} l={k.toUpperCase()} v={String(v)} a={k==='status'&&v==='ok'} />)}</Card></div><div style={{ marginTop:14, fontSize:11, color:C.muted }}>If offline: <span style={{ color:C.amber }}>python supervisor_ai.py</span></div></>}</div>;
}

function ApiPing() {
  const [online,setOnline]=useState(null);
  useState(()=>{ fetch(`${API}/health`,{signal:AbortSignal.timeout(3000)}).then(r=>setOnline(r.ok)).catch(()=>setOnline(false)); },[]);
  return <div style={{ margin:'0 12px 12px', padding:'10px 12px', background:'rgba(0,0,0,0.3)', borderRadius:4, border:`1px solid ${C.border2}`, fontSize:10, display:'flex', justifyContent:'space-between', alignItems:'center' }}><span style={{ color:C.muted, letterSpacing:'.06em' }}>AGENT_API</span><div style={{ display:'flex', alignItems:'center', gap:6 }}><div style={{ width:6, height:6, borderRadius:'50%', background:online===null?C.amber:online?C.green:C.red }} /><span style={{ color:online===null?C.amber:online?C.green:C.red, letterSpacing:'.06em' }}>{online===null?'CHECKING':online?'ONLINE':'OFFLINE'}</span></div></div>;
}

const Hdr    = ({title,sub}) => <div style={{ marginBottom:28 }}><div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:6 }}><div style={{ width:3, height:20, background:C.amber, borderRadius:2 }} /><h2 style={{ color:'#fff', fontSize:16, letterSpacing:'.1em' }}>{title}</h2></div><p style={{ color:C.muted, fontSize:11, paddingLeft:13, letterSpacing:'.04em' }}>{sub}</p></div>;
const SL     = ({children}) => <div style={{ fontSize:10, color:C.amber, letterSpacing:'.12em', marginBottom:8, marginTop:20 }}>{children}</div>;
const Lbl    = ({children}) => <div style={{ fontSize:10, color:C.muted, letterSpacing:'.08em', marginBottom:6 }}>{children}</div>;
const Card   = ({children}) => <div style={{ background:C.bg3, border:`1px solid ${C.border2}`, borderRadius:4, padding:'14px 16px', marginBottom:8 }}>{children}</div>;
const Row    = ({l,v,a})    => <div style={{ display:'flex', gap:12, padding:'4px 0', alignItems:'flex-start', borderBottom:`1px solid ${C.border2}`, marginBottom:4 }}><div style={{ fontSize:10, color:C.amber, letterSpacing:'.06em', minWidth:140, flexShrink:0, paddingTop:1 }}>{l}</div><div style={{ fontSize:12, color:a?'#fff':C.text, fontWeight:a?700:400, lineHeight:1.5, wordBreak:'break-word' }}>{v}</div></div>;
const IF     = ({label,placeholder,v,s}) => <div><Lbl>$ {label.toLowerCase()}</Lbl><input value={v} onChange={e=>s(e.target.value)} placeholder={placeholder} style={{ width:'100%', padding:'10px 12px', borderRadius:4, fontSize:12, background:C.bg3, border:`1px solid ${C.border}`, color:C.text, outline:'none', fontFamily:C.mono, boxSizing:'border-box' }} /></div>;
const Err    = ({msg}) => <div style={{ marginTop:12, padding:'12px 16px', background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.25)', borderRadius:4, fontSize:12, color:C.red }}>⚠ {msg}</div>;
const RunBtn = ({onClick,loading,label}) => <button onClick={onClick} disabled={loading} style={{ padding:'11px 24px', borderRadius:4, fontSize:12, fontWeight:700, letterSpacing:'.1em', background:loading?'rgba(245,158,11,0.1)':C.amber, color:loading?C.amber:'#000', border:`1px solid ${C.amber}`, cursor:loading?'not-allowed':'pointer', marginBottom:6, display:'flex', alignItems:'center', gap:8 }}>{loading&&<span style={{ display:'inline-block', width:10, height:10, border:`2px solid ${C.amber}`, borderTop:'2px solid transparent', borderRadius:'50%', animation:'spin 0.7s linear infinite' }} />}{loading?'PROCESSING…':`▶ ${label}`}<style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style></button>;
