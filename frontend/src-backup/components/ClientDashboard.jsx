import { useState, useEffect } from 'react';
import { useContract, JobStatus } from '../hooks/useContract';
import JobCard from './JobCard';

export default function ClientDashboard({ wallet }) {
  const { postJob, assignSupervisor, clientApprove, cancelJob, raiseDispute,
          getAllJobs, getProgressLogs, loading, txHash, error, clearFeedback } = useContract(wallet.provider);

  const [jobs, setJobs]       = useState([]);
  const [form, setForm]       = useState({ title:'', description:'', skill:'', level:0, payment:'' });
  const [msg,  setMsg]        = useState(null);
  const [supInput, setSupInput] = useState({});
  const [logs, setLogs]       = useState({});

  const loadJobs = async () => {
    try {
      const all = await getAllJobs();
      setJobs(all.filter(j => j.client.toLowerCase() === wallet.account.toLowerCase()));
    } catch { }
  };

  useEffect(() => { loadJobs(); }, [wallet.account]);

  const handlePost = async () => {
    clearFeedback(); setMsg(null);
    if (!form.title || !form.description || !form.skill || !form.payment) {
      setMsg({ type:'error', text:'All fields are required.' }); return;
    }
    try {
      await postJob(form.title, form.description, form.skill, form.level, form.payment);
      setMsg({ type:'success', text:'✅ Job posted! ETH locked in escrow.' });
      setForm({ title:'', description:'', skill:'', level:0, payment:'' });
      await loadJobs();
    } catch(e) { setMsg({ type:'error', text: e.message }); }
  };

  const handleAssign = async (jobId) => {
    try {
      await assignSupervisor(jobId, supInput[jobId]);
      setSupInput(p => ({ ...p, [jobId]:'' }));
      await loadJobs();
    } catch { }
  };

  const loadLogs = async (jobId) => {
    try {
      const l = await getProgressLogs(jobId);
      setLogs(p => ({ ...p, [jobId]: l }));
    } catch { }
  };

  const byStatus = (s) => jobs.filter(j => JobStatus[Number(j.status)] === s);

  const inputStyle = { width:'100%', background:'#1e242e', border:'1px solid #2a3142',
    borderRadius:6, color:'#e8ecf0', fontSize:14, padding:'10px 14px', marginBottom:12,
    outline:'none', fontFamily:'inherit' };
  const labelStyle = { display:'block', fontSize:12, fontWeight:700, textTransform:'uppercase',
    letterSpacing:'0.08em', color:'#8892a4', marginBottom:6 };
  const btnPrimary = { background:'#00e5ff', color:'#000', border:'none', borderRadius:6,
    padding:'10px 20px', fontWeight:700, fontSize:13, cursor:'pointer', width:'100%' };
  const btnSuccess = { background:'rgba(0,230,118,0.12)', color:'#00e676', border:'1px solid rgba(0,230,118,0.3)',
    borderRadius:6, padding:'6px 14px', fontWeight:700, fontSize:12, cursor:'pointer' };
  const btnDanger  = { background:'rgba(255,23,68,0.12)', color:'#ff1744', border:'1px solid rgba(255,23,68,0.3)',
    borderRadius:6, padding:'6px 14px', fontWeight:700, fontSize:12, cursor:'pointer' };

  return (
    <div>
      <h2 style={{ color:'#e8ecf0', marginBottom:24 }}>Client Dashboard</h2>

      <div style={{ background:'#161b22', border:'1px solid #2a3142', borderRadius:10, padding:24, marginBottom:32 }}>
        <h3 style={{ color:'#00e5ff', marginBottom:16 }}>Post a New Job</h3>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
          <div><label style={labelStyle}>Job Title</label>
            <input style={inputStyle} placeholder="e.g. Build a React Dashboard"
                   value={form.title} onChange={e => setForm(p=>({...p,title:e.target.value}))} /></div>
          <div><label style={labelStyle}>Required Skill</label>
            <input style={inputStyle} placeholder="e.g. React, Solidity"
                   value={form.skill} onChange={e => setForm(p=>({...p,skill:e.target.value}))} /></div>
        </div>
        <label style={labelStyle}>Description</label>
        <textarea style={{...inputStyle, minHeight:80, resize:'vertical'}} placeholder="Describe the work..."
                  value={form.description} onChange={e => setForm(p=>({...p,description:e.target.value}))} />
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
          <div><label style={labelStyle}>Skill Level</label>
            <select style={inputStyle} value={form.level} onChange={e => setForm(p=>({...p,level:e.target.value}))}>
              <option value={0}>Beginner</option>
              <option value={1}>Intermediate</option>
              <option value={2}>Expert</option>
            </select></div>
          <div><label style={labelStyle}>Payment (ETH)</label>
            <input style={inputStyle} type="number" step="0.01" placeholder="e.g. 0.5"
                   value={form.payment} onChange={e => setForm(p=>({...p,payment:e.target.value}))} /></div>
        </div>
        {msg && <div style={{ padding:'12px 16px', borderRadius:6, marginBottom:12, fontSize:13,
          background: msg.type==='success' ? 'rgba(0,230,118,0.12)' : 'rgba(255,23,68,0.12)',
          color: msg.type==='success' ? '#00e676' : '#ff1744',
          borderLeft: `3px solid ${msg.type==='success' ? '#00e676' : '#ff1744'}` }}>{msg.text}</div>}
        {txHash && <div style={{ fontSize:11, color:'#8892a4', marginBottom:12 }}>TX: {txHash}</div>}
        <button style={btnPrimary} onClick={handlePost} disabled={loading}>
          {loading ? 'Waiting for MetaMask…' : '🔒 Post Job & Lock Escrow'}
        </button>
      </div>

      {byStatus('OPEN').length > 0 && (
        <Section title="Open Jobs">
          {byStatus('OPEN').map(job => (
            <JobCard key={job.id.toString()} job={job}>
              <button style={btnDanger} onClick={async()=>{await cancelJob(job.id);loadJobs();}} disabled={loading}>
                Cancel & Refund
              </button>
            </JobCard>
          ))}
        </Section>
      )}

      {byStatus('ACCEPTED').length > 0 && (
        <Section title="Accepted — Assign Supervisor">
          {byStatus('ACCEPTED').map(job => (
            <JobCard key={job.id.toString()} job={job}>
              <input style={{...inputStyle, marginBottom:0, flex:1}} placeholder="Supervisor address 0x…"
                     value={supInput[job.id]||''} onChange={e=>setSupInput(p=>({...p,[job.id]:e.target.value}))} />
              <button style={btnSuccess} onClick={()=>handleAssign(job.id)} disabled={loading}>Assign</button>
            </JobCard>
          ))}
        </Section>
      )}

      {[...byStatus('IN_PROGRESS'),...byStatus('COMPLETED')].length > 0 && (
        <Section title="In Progress / Review">
          {[...byStatus('IN_PROGRESS'),...byStatus('COMPLETED')].map(job => (
            <JobCard key={job.id.toString()} job={job}>
              {JobStatus[Number(job.status)]==='COMPLETED' && !job.clientApproved && (
                <button style={btnSuccess} onClick={async()=>{await clientApprove(job.id);loadJobs();}} disabled={loading}>
                  ✍️ Approve Work
                </button>
              )}
              <button style={{...btnSuccess,background:'transparent',border:'1px solid #2a3142',color:'#8892a4'}}
                      onClick={()=>loadLogs(job.id)}>📋 View Logs</button>
              <button style={btnDanger} onClick={async()=>{await raiseDispute(job.id);loadJobs();}} disabled={loading}>
                ⚠️ Dispute
              </button>
              {logs[job.id] && (
                <div style={{ width:'100%', marginTop:8, background:'#1e242e', borderRadius:6, padding:12 }}>
                  {logs[job.id].length===0 ? <p style={{fontSize:13,color:'#525c6e'}}>No logs yet.</p>
                    : logs[job.id].map((l,i)=>(
                      <p key={i} style={{fontSize:13,color:'#8892a4',borderLeft:'2px solid #00e5ff',paddingLeft:8,marginBottom:4}}>
                        {i+1}. {l}
                      </p>))}
                </div>
              )}
            </JobCard>
          ))}
        </Section>
      )}

      {[...byStatus('PAID'),...byStatus('DISPUTED')].length > 0 && (
        <Section title="Closed">
          {[...byStatus('PAID'),...byStatus('DISPUTED')].map(job=>(
            <JobCard key={job.id.toString()} job={job} />
          ))}
        </Section>
      )}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom:32 }}>
      <h3 style={{ fontSize:13, color:'#8892a4', textTransform:'uppercase', letterSpacing:'0.06em',
                   fontWeight:700, marginBottom:14 }}>{title}</h3>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))', gap:16 }}>
        {children}
      </div>
    </div>
  );
}