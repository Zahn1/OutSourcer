import { useState, useEffect } from 'react';
import { useContract, JobStatus } from '../hooks/useContract';
import JobCard from './JobCard';

export default function JobBoard({ wallet }) {
  const { getAllJobs, loading } = useContract(wallet.provider);
  const [jobs,   setJobs]   = useState([]);
  const [filter, setFilter] = useState('ALL');

  const load = async () => {
    try { setJobs(await getAllJobs()); } catch { }
  };

  useEffect(() => { load(); }, [wallet.provider]);

  const counts = {};
  jobs.forEach(j => {
    const s = JobStatus[Number(j.status)];
    counts[s] = (counts[s] || 0) + 1;
  });

  const filtered = filter === 'ALL' ? jobs
    : jobs.filter(j => JobStatus[Number(j.status)] === filter);

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
        <div>
          <h2 style={{ fontSize:22, color:'#e8ecf0' }}>Job Board</h2>
          <p style={{ color:'#8892a4', fontSize:13, marginTop:4 }}>{jobs.length} jobs on-chain</p>
        </div>
        <button onClick={load} disabled={loading}
          style={{ background:'transparent', border:'1px solid #2a3142', color:'#8892a4',
                   padding:'6px 14px', borderRadius:6, cursor:'pointer', fontSize:13 }}>
          {loading ? 'Loading…' : '↻ Refresh'}
        </button>
      </div>

      <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:20 }}>
        {['ALL','OPEN','IN_PROGRESS','COMPLETED','PAID','DISPUTED'].map(s => (
          <button key={s} onClick={() => setFilter(s)}
            style={{ background: filter===s ? 'rgba(0,229,255,0.12)' : '#161b22',
                     border: `1px solid ${filter===s ? '#00e5ff' : '#2a3142'}`,
                     color: filter===s ? '#00e5ff' : '#8892a4',
                     padding:'5px 14px', borderRadius:100, fontSize:12, cursor:'pointer' }}>
            {s.replace('_',' ')} {s==='ALL' ? jobs.length : (counts[s]||0)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign:'center', padding:'48px 24px', color:'#525c6e' }}>
          <div style={{ fontSize:48, marginBottom:12 }}>🗂</div>
          <p>No jobs yet. Post the first job in the Client tab.</p>
        </div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(320px,1fr))', gap:16 }}>
          {filtered.map(job => <JobCard key={job.id.toString()} job={job} />)}
        </div>
      )}
    </div>
  );
}