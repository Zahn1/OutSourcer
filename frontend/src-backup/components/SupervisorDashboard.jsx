import { useState, useEffect } from 'react';
import { useContract, JobStatus } from '../hooks/useContract';
import JobCard from './JobCard';

export default function SupervisorDashboard({ wallet }) {
  const { supervisorApprove, raiseDispute, getAllJobs, getProgressLogs,
          loading, txHash, clearFeedback } = useContract(wallet.provider);

  const [myJobs, setMyJobs] = useState([]);
  const [logs,   setLogs]   = useState({});
  const [msg,    setMsg]    = useState(null);

  const load = async () => {
    try {
      const all = await getAllJobs();
      setMyJobs(all.filter(j => j.supervisor?.toLowerCase() === wallet.account.toLowerCase()));
    } catch { }
  };

  useEffect(() => { load(); }, [wallet.account]);

  const loadLogs = async (jobId) => {
    try { setLogs(async p=>({...p,[jobId]:await getProgressLogs(jobId)})); } catch { }
  };

  const handleApprove = async (jobId) => {
    clearFeedback(); setMsg(null);
    try {
      await supervisorApprove(jobId);
      setMsg({type:'success', text:`✅ Job #${jobId} approved!`});
      load();
    } catch(e) { setMsg({type:'error', text:e.message}); }
  };

  const btnSuccess = { background:'rgba(0,230,118,0.12)', color:'#00e676', border:'1px solid rgba(0,230,118,0.3)',
    borderRadius:6, padding:'6px 14px', fontWeight:700, fontSize:12, cursor:'pointer' };
  const btnDanger  = { background:'rgba(255,23,68,0.12)', color:'#ff1744', border:'1px solid rgba(255,23,68,0.3)',
    borderRadius:6, padding:'6px 14px', fontWeight:700, fontSize:12, cursor:'pointer' };
  const btnGhost   = { background:'transparent', color:'#8892a4', border:'1px solid #2a3142',
    borderRadius:6, padding:'6px 14px', fontWeight:700, fontSize:12, cursor:'pointer' };

  const completed  = myJobs.filter(j=>JobStatus[Number(j.status)]==='COMPLETED');
  const active     = myJobs.filter(j=>JobStatus[Number(j.status)]==='IN_PROGRESS');
  const closed     = myJobs.filter(j=>['PAID','DISPUTED'].includes(JobStatus[Number(j.status)]));

  return (
    <div>
      <h2 style={{ color:'#e8ecf0', marginBottom:6 }}>Supervisor Dashboard</h2>
      <p style={{ color:'#8892a4', fontSize:13, marginBottom:24 }}>
        Review progress logs and approve completed work assigned to you.
      </p>

      {msg && <div style={{ padding:'12px 16px', borderRadius:6, marginBottom:20, fontSize:13,
        background:msg.type==='success'?'rgba(0,230,118,0.12)':'rgba(255,23,68,0.12)',
        color:msg.type==='success'?'#00e676':'#ff1744',
        borderLeft:`3px solid ${msg.type==='success'?'#00e676':'#ff1744'}` }}>{msg.text}</div>}

      {myJobs.length === 0 ? (
        <div style={{ textAlign:'center', padding:'48px 24px', color:'#525c6e' }}>
          <div style={{ fontSize:48, marginBottom:12 }}>🔍</div>
          <p>You have not been assigned to any jobs yet.</p>
        </div>
      ) : (<>
        {completed.length > 0 && (
          <Section title={`Awaiting Your Approval (${completed.length})`}>
            {completed.map(job=>(
              <JobCard key={job.id.toString()} job={job}>
                <button style={btnGhost} onClick={()=>loadLogs(job.id)}>📋 Review Logs</button>
                {!job.supervisorApproved && (
                  <button style={btnSuccess} onClick={()=>handleApprove(job.id)} disabled={loading}>
                    ✍️ Approve & Sign
                  </button>
                )}
                <button style={btnDanger} onClick={async()=>{await raiseDispute(job.id);load();}} disabled={loading}>
                  ⚠️ Dispute
                </button>
                {logs[job.id] && (
                  <div style={{ width:'100%', marginTop:8, background:'#1e242e', borderRadius:6, padding:12 }}>
                    {logs[job.id].length===0 ? <p style={{fontSize:13,color:'#525c6e'}}>No logs yet.</p>
                      : logs[job.id].map((l,i)=>(
                        <div key={i} style={{ display:'flex', gap:10, marginBottom:6, padding:'8px 10px',
                          background:'#161b22', borderRadius:6, borderLeft:'2px solid #00e5ff' }}>
                          <span style={{fontSize:11,color:'#525c6e',minWidth:20}}>#{i+1}</span>
                          <span style={{fontSize:13,color:'#8892a4'}}>{l}</span>
                        </div>))}
                  </div>
                )}
              </JobCard>
            ))}
          </Section>
        )}
        {active.length > 0 && (
          <Section title={`Monitoring (${active.length})`}>
            {active.map(job=>(
              <JobCard key={job.id.toString()} job={job}>
                <button style={btnGhost} onClick={()=>loadLogs(job.id)}>📋 View Progress</button>
                {logs[job.id] && (
                  <div style={{ width:'100%', marginTop:8, background:'#1e242e', borderRadius:6, padding:12 }}>
                    {logs[job.id].map((l,i)=>(
                      <p key={i} style={{fontSize:13,color:'#8892a4',borderLeft:'2px solid #525c6e',paddingLeft:8,marginBottom:4}}>
                        {i+1}. {l}
                      </p>))}
                  </div>
                )}
              </JobCard>
            ))}
          </Section>
        )}
        {closed.length > 0 && (
          <Section title={`Closed (${closed.length})`}>
            {closed.map(job=><JobCard key={job.id.toString()} job={job} />)}
          </Section>
        )}
      </>)}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom:32 }}>
      <h3 style={{ fontSize:13,color:'#8892a4',textTransform:'uppercase',letterSpacing:'0.06em',fontWeight:700,marginBottom:14 }}>{title}</h3>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))', gap:16 }}>{children}</div>
    </div>
  );
}