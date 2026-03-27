import { useState, useEffect } from 'react';
import { useContract, JobStatus } from '../hooks/useContract';
import JobCard from './JobCard';

export default function WorkerDashboard({ wallet }) {
  const { registerWorker, acceptJob, updateProgress, markComplete, raiseDispute,
          getAllJobs, getWorkerProfile, loading, error, clearFeedback } = useContract(wallet.provider);

  const [profile, setProfile] = useState(null);
  const [allJobs, setAllJobs] = useState([]);
  const [myJobs,  setMyJobs]  = useState([]);
  const [progressInputs, setPI] = useState({});
  const [regForm, setRegForm]   = useState({ name:'', skill:'', level:0, education:'' });
  const [msg, setMsg]           = useState(null);

  const load = async () => {
    try {
      const prof = await getWorkerProfile(wallet.account);
      setProfile(prof);
      const all = await getAllJobs();
      setAllJobs(all);
      setMyJobs(all.filter(j => j.worker.toLowerCase() === wallet.account.toLowerCase()));
    } catch { }
  };

  useEffect(() => { load(); }, [wallet.account]);

  const openJobs = allJobs.filter(j => JobStatus[Number(j.status)] === 'OPEN');

  const handleRegister = async () => {
    clearFeedback(); setMsg(null);
    if (!regForm.name || !regForm.skill) { setMsg({type:'error',text:'Name and skill required.'}); return; }
    try {
      await registerWorker(regForm.name, regForm.skill, regForm.level, regForm.education);
      setMsg({type:'success',text:'✅ Registered as worker!'});
      load();
    } catch(e) { setMsg({type:'error',text:e.message}); }
  };

  const inputStyle = { width:'100%', background:'#1e242e', border:'1px solid #2a3142', borderRadius:6,
    color:'#e8ecf0', fontSize:14, padding:'10px 14px', marginBottom:0, outline:'none', fontFamily:'inherit' };
  const labelStyle = { display:'block', fontSize:12, fontWeight:700, textTransform:'uppercase',
    letterSpacing:'0.08em', color:'#8892a4', marginBottom:6 };
  const btnSuccess = { background:'rgba(0,230,118,0.12)', color:'#00e676', border:'1px solid rgba(0,230,118,0.3)',
    borderRadius:6, padding:'6px 14px', fontWeight:700, fontSize:12, cursor:'pointer' };
  const btnDanger  = { background:'rgba(255,23,68,0.12)', color:'#ff1744', border:'1px solid rgba(255,23,68,0.3)',
    borderRadius:6, padding:'6px 14px', fontWeight:700, fontSize:12, cursor:'pointer' };

  return (
    <div>
      <h2 style={{ color:'#e8ecf0', marginBottom:24 }}>Worker Dashboard</h2>

      {profile && !profile.isRegistered ? (
        <div style={{ background:'#161b22', border:'1px solid #2a3142', borderRadius:10, padding:24, marginBottom:32 }}>
          <h3 style={{ color:'#00e5ff', marginBottom:16 }}>Register as a Worker</h3>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
            <div><label style={labelStyle}>Full Name</label>
              <input style={inputStyle} placeholder="Your name"
                     value={regForm.name} onChange={e=>setRegForm(p=>({...p,name:e.target.value}))} /></div>
            <div><label style={labelStyle}>Primary Skill</label>
              <input style={inputStyle} placeholder="e.g. Web Development"
                     value={regForm.skill} onChange={e=>setRegForm(p=>({...p,skill:e.target.value}))} /></div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
            <div><label style={labelStyle}>Skill Level</label>
              <select style={inputStyle} value={regForm.level} onChange={e=>setRegForm(p=>({...p,level:e.target.value}))}>
                <option value={0}>Beginner</option><option value={1}>Intermediate</option><option value={2}>Expert</option>
              </select></div>
            <div><label style={labelStyle}>Education</label>
              <input style={inputStyle} placeholder="e.g. BSc Computer Science"
                     value={regForm.education} onChange={e=>setRegForm(p=>({...p,education:e.target.value}))} /></div>
          </div>
          {msg && <div style={{ padding:'12px 16px', borderRadius:6, marginBottom:12, fontSize:13,
            background:msg.type==='success'?'rgba(0,230,118,0.12)':'rgba(255,23,68,0.12)',
            color:msg.type==='success'?'#00e676':'#ff1744',
            borderLeft:`3px solid ${msg.type==='success'?'#00e676':'#ff1744'}` }}>{msg.text}</div>}
          <button style={{ background:'#00e5ff', color:'#000', border:'none', borderRadius:6,
            padding:'10px', fontWeight:700, fontSize:13, cursor:'pointer', width:'100%' }}
            onClick={handleRegister} disabled={loading}>
            {loading ? 'Submitting…' : '🔧 Register as Worker'}
          </button>
        </div>
      ) : profile?.isRegistered && (
        <div style={{ background:'#161b22', border:'1px solid #2a3142', borderRadius:10, padding:24, marginBottom:32 }}>
          <h3 style={{ color:'#00e676', marginBottom:14 }}>✅ Worker Profile</h3>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:16 }}>
            {[['Name',profile.name],['Skill',profile.skill],['Education',profile.education],
              ['Reputation',`${profile.reputation}/100`],['Completed Jobs',profile.completedJobs.toString()]
            ].map(([l,v])=>(
              <div key={l}>
                <p style={{ fontSize:10,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.08em',color:'#525c6e',marginBottom:2 }}>{l}</p>
                <p style={{ fontSize:14, color:'#e8ecf0' }}>{v||'—'}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {profile?.isRegistered && openJobs.length > 0 && (
        <div style={{ marginBottom:32 }}>
          <h3 style={{ fontSize:13,color:'#8892a4',textTransform:'uppercase',letterSpacing:'0.06em',fontWeight:700,marginBottom:14 }}>
            Open Jobs ({openJobs.length})
          </h3>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))', gap:16 }}>
            {openJobs.map(job=>(
              <JobCard key={job.id.toString()} job={job}>
                <button style={btnSuccess} onClick={async()=>{await acceptJob(job.id);load();}} disabled={loading}>
                  ✋ Accept Job
                </button>
              </JobCard>
            ))}
          </div>
        </div>
      )}

      {myJobs.length > 0 && (
        <div>
          <h3 style={{ fontSize:13,color:'#8892a4',textTransform:'uppercase',letterSpacing:'0.06em',fontWeight:700,marginBottom:14 }}>
            My Jobs
          </h3>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))', gap:16 }}>
            {myJobs.map(job=>{
              const s = JobStatus[Number(job.status)];
              return (
                <JobCard key={job.id.toString()} job={job}>
                  {s==='IN_PROGRESS' && (<>
                    <div style={{ display:'flex', gap:8, width:'100%' }}>
                      <input style={{...inputStyle,flex:1}} placeholder="Log a progress update…"
                             value={progressInputs[job.id]||''} onChange={e=>setPI(p=>({...p,[job.id]:e.target.value}))} />
                      <button style={btnSuccess} onClick={async()=>{
                        await updateProgress(job.id,progressInputs[job.id]);setPI(p=>({...p,[job.id]:''}));
                      }} disabled={loading}>Log</button>
                    </div>
                    <button style={btnSuccess} onClick={async()=>{await markComplete(job.id);load();}} disabled={loading}>
                      ✅ Mark Complete
                    </button>
                    <button style={btnDanger} onClick={async()=>{await raiseDispute(job.id);load();}} disabled={loading}>
                      ⚠️ Dispute
                    </button>
                  </>)}
                  {s==='COMPLETED' && <span style={{fontSize:13,color:'#00e676'}}>✅ Awaiting approvals</span>}
                  {s==='PAID'      && <span style={{fontSize:13,color:'#00e676',fontWeight:700}}>💰 Payment received!</span>}
                </JobCard>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}