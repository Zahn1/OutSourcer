import { useState, useEffect, useCallback } from 'react';
import { useContract, JobStatus, formatEth } from '../hooks/useContract';
import StatusPill from './StatusPill';

const LEVELS = ['Beginner','Intermediate','Expert'];

function JobRow({ job, onAction, loading }) {
  const [open, setOpen]         = useState(false);
  const [supAddr, setSupAddr]   = useState('');
  const [logs, setLogs]         = useState(null);
  const { getProgressLogs }     = useContract(null);

  const status = JobStatus[Number(job.status)];

  const loadLogs = async () => {
    if (logs) { setLogs(null); return; }
    try { setLogs(await getProgressLogs(job.id)); } catch { setLogs([]); }
  };

  return (
    <div className="job-card">
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:16, cursor:'pointer' }} onClick={() => setOpen(o => !o)}>
        <div style={{ flex:1 }}>
          <div className="jc-title" style={{ marginBottom:6 }}>{job.title}</div>
          <div className="jc-meta">
            <span className="jc-meta-item">🎯 <strong>{job.requiredSkill}</strong></span>
            <span className="jc-meta-item">📅 Job #{Number(job.id)}</span>
            {job.worker && job.worker !== '0x0000000000000000000000000000000000000000' &&
              <span className="jc-meta-item">👷 Worker assigned</span>}
          </div>
        </div>
        <div style={{ display:'flex', gap:12, alignItems:'center', flexShrink:0 }}>
          <div className="jc-pay">{formatEth(job.payment)} ETH</div>
          <StatusPill status={status} />
          <span style={{ color:'var(--t2)', fontSize:16 }}>{open ? '▲' : '▼'}</span>
        </div>
      </div>

      {open && (
        <div style={{ borderTop:'1px solid var(--b0)', paddingTop:18, marginTop:14 }}>
          <p style={{ fontSize:14, color:'var(--t1)', marginBottom:16, lineHeight:1.6 }}>{job.description}</p>

          {/* Approval badges */}
          <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:16, flexWrap:'wrap' }}>
            {[['Client', job.clientApproved], ['Supervisor', job.supervisorApproved]].map(([lbl, done]) => (
              <span key={lbl} style={{
                fontSize:12, padding:'3px 12px', borderRadius:'var(--rf)', fontWeight:700,
                background: done ? 'var(--green-dim)' : 'var(--bg3)',
                color: done ? 'var(--green)' : 'var(--t2)',
                border: `1px solid ${done ? 'rgba(16,185,129,.2)' : 'var(--b1)'}`,
              }}>{done ? '✓' : '○'} {lbl}</span>
            ))}
            {job.clientApproved && job.supervisorApproved &&
              <span className="pill pill-green">✅ Funds Released</span>}
          </div>

          {/* Actions */}
          <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
            {status === 'ACCEPTED' && (
              <>
                <input className="inp" style={{ flex:1, minWidth:240 }} placeholder="Assign supervisor address 0x…"
                  value={supAddr} onChange={e => setSupAddr(e.target.value)} />
                <button className="btn btn-brand btn-sm" disabled={loading || !supAddr}
                  onClick={() => onAction('assignSupervisor', job.id, supAddr)}>
                  Assign Supervisor
                </button>
              </>
            )}
            {(status === 'COMPLETED') && !job.clientApproved && (
              <button className="btn btn-success btn-sm" disabled={loading}
                onClick={() => onAction('clientApprove', job.id)}>
                ✍️ Approve Work
              </button>
            )}
            {status === 'IN_PROGRESS' && (
              <button className="btn btn-danger btn-sm" disabled={loading}
                onClick={() => onAction('raiseDispute', job.id)}>
                ⚠️ Raise Dispute
              </button>
            )}
            {status === 'OPEN' && (
              <button className="btn btn-danger btn-sm" disabled={loading}
                onClick={() => onAction('cancelJob', job.id)}>
                Cancel & Refund
              </button>
            )}
            <button className="btn btn-ghost btn-sm" onClick={loadLogs}>
              {logs ? 'Hide Logs' : '📋 View Logs'}
            </button>
          </div>

          {logs && (
            <div style={{ marginTop:14, background:'var(--bg3)', borderRadius:'var(--r)', padding:14 }}>
              {logs.length === 0
                ? <p style={{ fontSize:13, color:'var(--t2)' }}>No progress logs yet.</p>
                : logs.map((l, i) => (
                    <div key={i} style={{ fontSize:13, color:'var(--t1)', borderLeft:'2px solid var(--brand)', paddingLeft:10, marginBottom:8 }}>
                      <span style={{ color:'var(--t2)', marginRight:8 }}>#{i+1}</span>{l}
                    </div>
                  ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ClientDashboard({ wallet }) {
  const { postJob, assignSupervisor, clientApprove, cancelJob, raiseDispute,
          getAllJobs, loading, txHash, error, clearFeedback } = useContract(wallet.provider);

  const [view,  setView]  = useState('overview');
  const [jobs,  setJobs]  = useState([]);
  const [msg,   setMsg]   = useState(null);
  const [form,  setForm]  = useState({ title:'', description:'', skill:'', level:'1', payment:'' });

  const myJobs = jobs.filter(j => j.client?.toLowerCase() === wallet.account?.toLowerCase());

  const loadJobs = useCallback(async () => {
    try { setJobs(await getAllJobs()); } catch { /* contract not deployed yet */ }
  }, [getAllJobs]);

  useEffect(() => { loadJobs(); }, [loadJobs]);

  const handlePost = async () => {
    if (!form.title || !form.description || !form.skill || !form.payment) {
      setMsg({ t:'error', m:'All fields are required.' }); return;
    }
    clearFeedback(); setMsg(null);
    try {
      await postJob(form.title, form.description, form.skill, Number(form.level), form.payment);
      setMsg({ t:'success', m:`✅ Job posted! ${form.payment} ETH locked in escrow.` });
      setForm({ title:'', description:'', skill:'', level:'1', payment:'' });
      await loadJobs();
      setView('jobs');
    } catch(e) { setMsg({ t:'error', m: e?.reason || e?.message || 'Transaction failed' }); }
  };

  const handleAction = async (action, jobId, arg) => {
    clearFeedback(); setMsg(null);
    try {
      if (action === 'assignSupervisor') await assignSupervisor(jobId, arg);
      if (action === 'clientApprove')    await clientApprove(jobId);
      if (action === 'cancelJob')        await cancelJob(jobId);
      if (action === 'raiseDispute')     await raiseDispute(jobId);
      setMsg({ t:'success', m:'Transaction confirmed ✅' });
      await loadJobs();
    } catch(e) { setMsg({ t:'error', m: e?.reason || e?.message || 'Transaction failed' }); }
  };

  const byStatus = s => myJobs.filter(j => JobStatus[Number(j.status)] === s);
  const navItems = [
    { id:'overview', icon:'📊', label:'Overview'   },
    { id:'post',     icon:'➕', label:'Post a Job'  },
    { id:'jobs',     icon:'💼', label:'My Jobs'     },
    { id:'payments', icon:'💰', label:'Payments'    },
  ];

  return (
    <div className="dash">
      {/* Sidebar */}
      <div className="dash-side">
        <div className="dash-side-card">
          <div style={{ textAlign:'center', marginBottom:18 }}>
            <div style={{ width:56, height:56, borderRadius:'50%', background:'linear-gradient(135deg,var(--brand),var(--teal))', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, margin:'0 auto 12px' }}>💼</div>
            <div style={{ fontWeight:700, fontSize:15 }}>Client Account</div>
            <div style={{ fontFamily:'var(--fm)', fontSize:11, color:'var(--t1)', marginTop:4 }}>{wallet.shortAccount}</div>
            <div style={{ color:'var(--green)', fontWeight:700, marginTop:4 }}>{wallet.balance} ETH</div>
          </div>
          {navItems.map(n => (
            <button key={n.id} className={`dash-nav-btn ${view===n.id?'on':''}`} onClick={() => { setMsg(null); setView(n.id); }}>
              <span className="dash-nav-icon">{n.icon}</span>{n.label}
            </button>
          ))}
        </div>
        {!wallet.isCorrectNetwork && (
          <div className="alert alert-warn" style={{ fontSize:13 }}>
            ⚠️ Wrong network.
            <button className="btn btn-sm btn-ghost" style={{ marginTop:8, width:'100%' }} onClick={wallet.switchNetwork}>
              Switch to Hardhat Local
            </button>
          </div>
        )}
      </div>

      {/* Main content */}
      <div className="dash-main fade-up">
        {msg && <div className={`alert alert-${msg.t==='error'?'error':'success'}`}>{msg.m}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        {txHash && <div className="alert alert-info" style={{ fontSize:12 }}>TX: <span style={{ fontFamily:'var(--fm)' }}>{txHash}</span></div>}

        {/* Overview */}
        {view === 'overview' && (
          <>
            <div className="dash-hd"><h2>Client Overview</h2><p>Your jobs and payments at a glance</p></div>
            <div className="stats-row">
              {[
                { val: myJobs.length,             lbl:'Total Jobs' },
                { val: byStatus('OPEN').length,    lbl:'Open' },
                { val: byStatus('PAID').length,    lbl:'Completed' },
                { val: myJobs.reduce((a,j) => a + parseFloat(formatEth(j.payment)||0), 0).toFixed(3) + ' ETH', lbl:'Total Escrowed' },
              ].map(s => (
                <div key={s.lbl} className="stat-mini">
                  <div className="stat-mini-val">{s.val}</div>
                  <div className="stat-mini-lbl">{s.lbl}</div>
                </div>
              ))}
            </div>
            {myJobs.length === 0 ? (
              <div className="job-card" style={{ textAlign:'center', padding:'48px 24px' }}>
                <div style={{ fontSize:48, marginBottom:14 }}>💼</div>
                <h3 style={{ marginBottom:8 }}>No jobs posted yet</h3>
                <p style={{ color:'var(--t1)', marginBottom:22 }}>Post your first job and find the perfect freelancer</p>
                <button className="btn btn-brand btn-lg" onClick={() => setView('post')}>Post a Job →</button>
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                {myJobs.map(j => <JobRow key={j.id.toString()} job={j} onAction={handleAction} loading={loading} />)}
              </div>
            )}
          </>
        )}

        {/* Post Job */}
        {view === 'post' && (
          <>
            <div className="dash-hd"><h2>Post a New Job</h2><p>ETH is locked in escrow the moment you post — you only pay if you approve the work</p></div>
            <div className="form-card">
              <h3>Job Details</h3>
              <div className="grid2">
                <div className="field">
                  <label>Job Title</label>
                  <input className="inp" placeholder="e.g. Build a DeFi Dashboard"
                    value={form.title} onChange={e => setForm(p => ({ ...p, title:e.target.value }))} />
                </div>
                <div className="field">
                  <label>Required Skill</label>
                  <input className="inp" placeholder="e.g. React, Solidity, Python"
                    value={form.skill} onChange={e => setForm(p => ({ ...p, skill:e.target.value }))} />
                </div>
              </div>
              <div className="field">
                <label>Job Description</label>
                <textarea className="txta" rows={5} placeholder="Describe the work in detail — deliverables, requirements, timeline..."
                  value={form.description} onChange={e => setForm(p => ({ ...p, description:e.target.value }))} />
              </div>
              <div className="grid2">
                <div className="field">
                  <label>Experience Level</label>
                  <select className="sel" value={form.level} onChange={e => setForm(p => ({ ...p, level:e.target.value }))}>
                    <option value="0">Beginner</option>
                    <option value="1">Intermediate</option>
                    <option value="2">Expert</option>
                  </select>
                </div>
                <div className="field">
                  <label>Payment in ETH (locked in escrow)</label>
                  <input className="inp" type="number" step="0.01" min="0.001" placeholder="e.g. 1.5"
                    value={form.payment} onChange={e => setForm(p => ({ ...p, payment:e.target.value }))} />
                </div>
              </div>
              <div className="alert alert-info" style={{ marginBottom:20 }}>
                🔒 <strong>{form.payment || '0'} ETH</strong> will be locked in the smart contract escrow on posting. Released only after both client and supervisor approve.
              </div>
              <button className="btn btn-brand btn-lg btn-full" onClick={handlePost} disabled={loading}>
                {loading ? <><span className="spin" />&nbsp;Confirm in MetaMask…</> : `🔒 Post Job & Lock ${form.payment || '0'} ETH`}
              </button>
            </div>
          </>
        )}

        {/* My Jobs */}
        {view === 'jobs' && (
          <>
            <div className="dash-hd" style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div><h2>My Jobs</h2><p>{myJobs.length} jobs on-chain</p></div>
              <div style={{ display:'flex', gap:10 }}>
                <button className="btn btn-ghost btn-sm" onClick={loadJobs} disabled={loading}>↻ Refresh</button>
                <button className="btn btn-brand btn-sm" onClick={() => setView('post')}>+ Post New Job</button>
              </div>
            </div>
            {myJobs.length === 0 ? (
              <div className="job-card" style={{ textAlign:'center', padding:'48px 24px' }}>
                <div style={{ fontSize:48, marginBottom:14 }}>📭</div>
                <h3 style={{ marginBottom:8 }}>No jobs yet</h3>
                <button className="btn btn-brand" style={{ marginTop:12 }} onClick={() => setView('post')}>Post Your First Job</button>
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                {myJobs.map(j => <JobRow key={j.id.toString()} job={j} onAction={handleAction} loading={loading} />)}
              </div>
            )}
          </>
        )}

        {/* Payments */}
        {view === 'payments' && (
          <>
            <div className="dash-hd"><h2>Payment History</h2><p>All on-chain transactions</p></div>
            {byStatus('PAID').length === 0 ? (
              <div className="job-card" style={{ textAlign:'center', padding:'48px 24px' }}>
                <div style={{ fontSize:48, marginBottom:14 }}>💳</div>
                <h3 style={{ marginBottom:8 }}>No payments yet</h3>
                <p style={{ color:'var(--t1)' }}>Payments appear here once jobs are completed and approved by both parties</p>
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                {byStatus('PAID').map(j => <JobRow key={j.id.toString()} job={j} onAction={handleAction} loading={loading} />)}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
