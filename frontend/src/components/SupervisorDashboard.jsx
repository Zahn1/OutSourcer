import { useState, useEffect, useCallback } from 'react';
import { useContract, JobStatus, formatEth, shortAddr } from '../hooks/useContract';
import StatusPill from './StatusPill';

export default function SupervisorDashboard({ wallet }) {
  const { supervisorApprove, raiseDispute, getAllJobs, getProgressLogs,
          loading, txHash, error, clearFeedback } = useContract(wallet.provider);

  const [allJobs, setAllJobs] = useState([]);
  const [logs,    setLogs]    = useState({});
  const [msg,     setMsg]     = useState(null);

  const myJobs = allJobs.filter(j =>
    j.supervisor?.toLowerCase() === wallet.account?.toLowerCase()
  );

  const load = useCallback(async () => {
    try { setAllJobs(await getAllJobs()); } catch {}
  }, [getAllJobs]);

  useEffect(() => { load(); }, [load]);

  const loadLogs = async (jobId) => {
    const key = jobId.toString();
    if (logs[key]) { setLogs(p => ({ ...p, [key]:null })); return; }
    try {
      const l = await getProgressLogs(jobId);
      setLogs(p => ({ ...p, [key]: l }));
    } catch {}
  };

  const handleApprove = async (jobId) => {
    clearFeedback(); setMsg(null);
    try {
      await supervisorApprove(jobId);
      setMsg({ t:'success', m:`✅ Job #${Number(jobId)} approved! Funds will release if client has also approved.` });
      await load();
    } catch(e) { setMsg({ t:'error', m: e?.reason || e?.message || 'Transaction failed' }); }
  };

  const handleDispute = async (jobId) => {
    clearFeedback(); setMsg(null);
    try {
      await raiseDispute(jobId);
      setMsg({ t:'success', m:'Dispute raised. Both parties have been notified.' });
      await load();
    } catch(e) { setMsg({ t:'error', m: e?.reason || e?.message || 'Transaction failed' }); }
  };

  const byStatus = s => myJobs.filter(j => JobStatus[Number(j.status)] === s);
  const pending  = byStatus('COMPLETED');
  const active   = byStatus('IN_PROGRESS');
  const closed   = [...byStatus('PAID'), ...byStatus('DISPUTED')];

  return (
    <div className="dash">
      {/* Sidebar */}
      <div className="dash-side">
        <div className="dash-side-card">
          <div style={{ textAlign:'center', marginBottom:18 }}>
            <div style={{ width:56, height:56, borderRadius:'50%', background:'linear-gradient(135deg,var(--purple),var(--brand))', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, margin:'0 auto 12px' }}>🔍</div>
            <div style={{ fontWeight:700, fontSize:15 }}>Supervisor Account</div>
            <div style={{ fontFamily:'var(--fm)', fontSize:11, color:'var(--t1)', marginTop:4 }}>{wallet.shortAccount}</div>
            <div style={{ color:'var(--green)', fontWeight:700, marginTop:4 }}>{wallet.balance} ETH</div>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:10, marginTop:16 }}>
            {[
              { lbl:'Assigned Jobs', val: myJobs.length },
              { lbl:'Awaiting Review', val: pending.length },
              { lbl:'Closed', val: closed.length },
            ].map(s => (
              <div key={s.lbl} style={{ display:'flex', justifyContent:'space-between', fontSize:13, padding:'8px 4px', borderBottom:'1px solid var(--b0)' }}>
                <span style={{ color:'var(--t1)' }}>{s.lbl}</span>
                <span style={{ fontWeight:700 }}>{s.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="dash-main fade-up">
        <div className="dash-hd" style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div><h2>Supervisor Panel</h2><p>Review progress logs and approve completed work</p></div>
          <button className="btn btn-ghost btn-sm" onClick={load} disabled={loading}>↻ Refresh</button>
        </div>

        {msg   && <div className={`alert alert-${msg.t==='error'?'error':'success'}`}>{msg.m}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        {txHash && <div className="alert alert-info" style={{ fontSize:12 }}>TX: <span style={{ fontFamily:'var(--fm)' }}>{txHash}</span></div>}

        {myJobs.length === 0 ? (
          <div className="job-card" style={{ textAlign:'center', padding:'48px 24px' }}>
            <div style={{ fontSize:48, marginBottom:16 }}>🔍</div>
            <h3 style={{ marginBottom:8 }}>No jobs assigned yet</h3>
            <p style={{ color:'var(--t1)', maxWidth:400, margin:'0 auto' }}>
              A client must assign you as supervisor on a job. Your wallet address must be entered by the client in their dashboard after a worker accepts the job.
            </p>
            <div style={{ marginTop:20, background:'var(--bg3)', borderRadius:'var(--r)', padding:14, display:'inline-block' }}>
              <div style={{ fontSize:11, color:'var(--t2)', marginBottom:4 }}>Your address to share with clients:</div>
              <div style={{ fontFamily:'var(--fm)', fontSize:13, color:'var(--brand2)' }}>{wallet.account}</div>
            </div>
          </div>
        ) : (
          <>
            {/* Awaiting Approval */}
            {pending.length > 0 && (
              <div>
                <div style={{ fontSize:12, fontWeight:700, letterSpacing:'.06em', textTransform:'uppercase', color:'var(--gold)', marginBottom:14 }}>
                  ⏳ Awaiting Your Approval ({pending.length})
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                  {pending.map(job => (
                    <JobReviewCard key={job.id.toString()} job={job} logs={logs} onLoadLogs={loadLogs}
                      onApprove={handleApprove} onDispute={handleDispute} loading={loading} showApprove />
                  ))}
                </div>
              </div>
            )}

            {/* Monitoring */}
            {active.length > 0 && (
              <div>
                <div style={{ fontSize:12, fontWeight:700, letterSpacing:'.06em', textTransform:'uppercase', color:'var(--purple)', marginBottom:14 }}>
                  👁 Monitoring ({active.length})
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                  {active.map(job => (
                    <JobReviewCard key={job.id.toString()} job={job} logs={logs} onLoadLogs={loadLogs}
                      onApprove={handleApprove} onDispute={handleDispute} loading={loading} showApprove={false} />
                  ))}
                </div>
              </div>
            )}

            {/* Closed */}
            {closed.length > 0 && (
              <div>
                <div style={{ fontSize:12, fontWeight:700, letterSpacing:'.06em', textTransform:'uppercase', color:'var(--t2)', marginBottom:14 }}>
                  ✓ Closed ({closed.length})
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                  {closed.map(job => (
                    <div key={job.id.toString()} className="job-card" style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <div>
                        <div className="jc-title" style={{ marginBottom:4 }}>{job.title}</div>
                        <div style={{ fontSize:13, color:'var(--t1)' }}>Worker: {shortAddr(job.worker)}</div>
                      </div>
                      <div style={{ textAlign:'right' }}>
                        <div className="jc-pay" style={{ marginBottom:6 }}>{formatEth(job.payment)} ETH</div>
                        <StatusPill status={JobStatus[Number(job.status)]} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function JobReviewCard({ job, logs, onLoadLogs, onApprove, onDispute, loading, showApprove }) {
  const status  = JobStatus[Number(job.status)];
  const logKey  = job.id.toString();
  const jobLogs = logs[logKey];

  return (
    <div className="job-card">
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:16, marginBottom:12 }}>
        <div style={{ flex:1 }}>
          <div className="jc-title">{job.title}</div>
          <div className="jc-meta">
            <span className="jc-meta-item">🔧 Worker: <strong>{shortAddr(job.worker)}</strong></span>
            <span className="jc-meta-item">👤 Client: {shortAddr(job.client)}</span>
          </div>
          <div style={{ display:'flex', gap:8, marginTop:10 }}>
            {[['Client', job.clientApproved], ['Supervisor', job.supervisorApproved]].map(([lbl, done]) => (
              <span key={lbl} style={{
                fontSize:11, padding:'3px 10px', borderRadius:'var(--rf)', fontWeight:700,
                background: done ? 'var(--green-dim)' : 'var(--bg3)',
                color: done ? 'var(--green)' : 'var(--t2)',
                border: `1px solid ${done ? 'rgba(16,185,129,.2)' : 'var(--b1)'}`,
              }}>{done ? '✓' : '○'} {lbl}</span>
            ))}
          </div>
        </div>
        <div style={{ textAlign:'right', flexShrink:0 }}>
          <div className="jc-pay">{formatEth(job.payment)} ETH</div>
          <StatusPill status={status} />
        </div>
      </div>

      <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => onLoadLogs(job.id)}>
          {jobLogs ? '▲ Hide Logs' : '📋 View Progress Logs'}
        </button>
        {showApprove && !job.supervisorApproved && (
          <button className="btn btn-success btn-sm" disabled={loading} onClick={() => onApprove(job.id)}>
            {loading ? <><span className="spin" />&nbsp;…</> : '✍️ Approve & Sign'}
          </button>
        )}
        <button className="btn btn-danger btn-sm" disabled={loading} onClick={() => onDispute(job.id)}>
          ⚠️ Raise Dispute
        </button>
      </div>

      {jobLogs && (
        <div style={{ marginTop:14, background:'var(--bg3)', borderRadius:'var(--r)', padding:14 }}>
          {jobLogs.length === 0
            ? <p style={{ fontSize:13, color:'var(--t2)' }}>No progress logs submitted yet.</p>
            : jobLogs.map((l, i) => (
                <div key={i} style={{ display:'flex', gap:10, marginBottom:8, padding:'8px 12px', background:'var(--bg2)', borderRadius:'var(--r)', borderLeft:'2px solid var(--brand)' }}>
                  <span style={{ fontSize:11, color:'var(--t2)', minWidth:24 }}>#{i+1}</span>
                  <span style={{ fontSize:13, color:'var(--t1)' }}>{l}</span>
                </div>
              ))}
        </div>
      )}
    </div>
  );
}
