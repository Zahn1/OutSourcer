import { useState, useEffect, useCallback } from 'react';
import { useContract, JobStatus, SkillLevelLabel, formatEth, shortAddr } from '../hooks/useContract';
import StatusPill from './StatusPill';

export default function FindWorkPage({ wallet, setPage }) {
  const { getAllJobs, acceptJob, getWorkerProfile,
          loading, txHash, error, clearFeedback } = useContract(wallet.provider);

  const [jobs,     setJobs]     = useState([]);
  const [selected, setSelected] = useState(null);
  const [profile,  setProfile]  = useState(null);
  const [search,   setSearch]   = useState('');
  const [levelF,   setLevelF]   = useState('all');
  const [msg,      setMsg]      = useState(null);
  const [fetching, setFetching] = useState(false);
  const [loadErr,  setLoadErr]  = useState(null);

  const load = useCallback(async () => {
    setFetching(true);
    setLoadErr(null);
    try {
      const all = await getAllJobs();
      console.log('Jobs loaded:', all);
      setJobs(all);
    } catch(e) {
      console.error('Load error:', e);
      setLoadErr(e?.message || 'Failed to load jobs');
    }
    setFetching(false);
  }, [getAllJobs]);

  const loadProfile = useCallback(async () => {
    if (!wallet.account || !wallet.provider) return;
    try {
      const p = await getWorkerProfile(wallet.account);
      setProfile(p);
    } catch {}
  }, [getWorkerProfile, wallet.account, wallet.provider]);

  // Load on mount AND whenever provider becomes available
  useEffect(() => {
    load();
    loadProfile();
  }, [load, loadProfile]);

  const openJobs = jobs.filter(j => JobStatus[Number(j.status)] === 'OPEN');

  const filtered = openJobs.filter(j => {
    const matchSearch = !search ||
      j.title.toLowerCase().includes(search.toLowerCase()) ||
      j.requiredSkill.toLowerCase().includes(search.toLowerCase());
    const matchLevel = levelF === 'all' || Number(j.requiredLevel) === Number(levelF);
    return matchSearch && matchLevel;
  });

  const handleAccept = async (job) => {
    if (!wallet.account) { wallet.connect(); return; }
    clearFeedback(); setMsg(null);
    try {
      await acceptJob(job.id);
      setMsg({ t:'success', m:'✅ Job accepted! Go to My Work to log progress.' });
      setSelected(null);
      await load();
      setTimeout(() => setPage('worker'), 1800);
    } catch(e) {
      setMsg({ t:'error', m: e?.reason || e?.message || 'Transaction failed' });
    }
  };

  const isWorker = profile?.isRegistered;

  return (
    <div style={{ maxWidth:1320, margin:'0 auto', padding:'32px 24px' }}>
      <div style={{ marginBottom:24 }}>
        <h2 style={{ fontSize:28, fontWeight:800, marginBottom:6 }}>Find Work</h2>
        <p style={{ color:'var(--t1)' }}>
          {fetching
            ? 'Loading jobs from blockchain…'
            : `${openJobs.length} open job${openJobs.length !== 1 ? 's' : ''} on-chain`}
        </p>
      </div>

      {/* Wallet not connected — read-only mode still works */}
      {!wallet.account && (
        <div className="alert alert-info" style={{ marginBottom:20 }}>
          💡 Connect your wallet to accept jobs.{' '}
          <button className="btn btn-sm btn-brand" style={{ marginLeft:8 }} onClick={wallet.connect}>
            Connect Wallet
          </button>
        </div>
      )}

      {/* Not registered warning */}
      {wallet.account && isWorker === false && (
        <div className="alert alert-warn" style={{ marginBottom:20 }}>
          ⚠️ Register as a worker before accepting jobs.{' '}
          <button className="btn btn-sm" style={{ background:'var(--gold)', color:'#000', marginLeft:8 }}
            onClick={() => setPage('worker')}>
            Register Now →
          </button>
        </div>
      )}

      {msg   && <div className={`alert alert-${msg.t === 'error' ? 'error' : 'success'}`}>{msg.m}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Load error with details */}
      {loadErr && (
        <div className="alert alert-error" style={{ marginBottom:20 }}>
          <div style={{ fontWeight:700, marginBottom:4 }}>Failed to load jobs</div>
          <div style={{ fontSize:12, fontFamily:'var(--fm)' }}>{loadErr}</div>
          <div style={{ marginTop:8, fontSize:13 }}>
            Make sure <strong>npx hardhat node</strong> is running in Terminal 1.
          </div>
          <button className="btn btn-sm btn-danger" style={{ marginTop:8 }} onClick={load}>
            Try Again
          </button>
        </div>
      )}

      {/* Search + filter */}
      <div style={{ display:'flex', gap:12, marginBottom:24 }}>
        <div style={{ flex:1, display:'flex', background:'var(--bg2)', border:'1px solid var(--b1)', borderRadius:'var(--r)', padding:'0 14px', gap:9, alignItems:'center' }}>
          <span style={{ color:'var(--t2)' }}>🔍</span>
          <input className="inp"
            style={{ background:'transparent', border:'none', boxShadow:'none', padding:'11px 0' }}
            placeholder="Search by title or skill..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="sel" style={{ width:180 }} value={levelF} onChange={e => setLevelF(e.target.value)}>
          <option value="all">Any Level</option>
          <option value="0">Beginner</option>
          <option value="1">Intermediate</option>
          <option value="2">Expert</option>
        </select>
        <button className="btn btn-ghost btn-sm" onClick={load} disabled={fetching}>
          {fetching ? <><span className="spin" />&nbsp;Loading…</> : '↻ Refresh'}
        </button>
      </div>

      {/* Content */}
      {fetching ? (
        <div style={{ textAlign:'center', padding:'64px 24px', color:'var(--t1)' }}>
          <span className="spin" style={{ width:32, height:32, borderWidth:3, margin:'0 auto 16px', display:'block' }} />
          <p>Loading jobs from blockchain…</p>
        </div>

      ) : filtered.length === 0 && !loadErr ? (
        <div style={{ textAlign:'center', padding:'64px 24px', background:'var(--bg2)', borderRadius:'var(--rxl)', border:'1px solid var(--b0)' }}>
          <div style={{ fontSize:48, marginBottom:14 }}>🗂</div>
          <h3 style={{ marginBottom:8 }}>
            {jobs.length === 0 ? 'No jobs loaded yet' : openJobs.length === 0 ? 'No open jobs right now' : 'No jobs match your search'}
          </h3>
          <p style={{ color:'var(--t1)', marginBottom:20 }}>
            {jobs.length === 0
              ? 'Click Refresh to load jobs from the blockchain.'
              : openJobs.length === 0
              ? 'All jobs have been accepted. Check back soon.'
              : 'Try clearing your search or filters.'}
          </p>
          <div style={{ display:'flex', gap:10, justifyContent:'center', flexWrap:'wrap' }}>
            <button className="btn btn-brand" onClick={load}>↻ Refresh Jobs</button>
            {openJobs.length === 0 && jobs.length === 0 && (
              <button className="btn btn-outline" onClick={() => setPage('client')}>Post the First Job →</button>
            )}
          </div>
        </div>

      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          {filtered.map(job => (
            <div key={job.id.toString()} className="job-card" style={{ cursor:'pointer' }}
              onClick={() => setSelected(job)}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:16, marginBottom:10 }}>
                <div style={{ flex:1 }}>
                  <div className="jc-title">{job.title}</div>
                  <div className="jc-meta">
                    <span className="jc-meta-item">🎯 <strong>{job.requiredSkill}</strong></span>
                    <span className="jc-meta-item">📊 <strong>{SkillLevelLabel[Number(job.requiredLevel)]}</strong></span>
                    <span className="jc-meta-item">👤 {shortAddr(job.client)}</span>
                    <span className="jc-meta-item">📋 Job #{Number(job.id)}</span>
                  </div>
                </div>
                <div style={{ textAlign:'right', flexShrink:0 }}>
                  <div className="jc-pay">{formatEth(job.payment)} ETH <small>escrow</small></div>
                  <StatusPill status={JobStatus[Number(job.status)]} />
                </div>
              </div>
              <p className="jc-desc">{job.description}</p>
              <div className="jc-footer">
                <div style={{ fontSize:12, color:'var(--t2)', fontFamily:'var(--fm)' }}>
                  Contract: {shortAddr('0x5FbDB2315678afecb367f032d93F642f64180aa3')}
                </div>
                <button className="btn btn-brand btn-sm"
                  onClick={e => { e.stopPropagation(); setSelected(job); }}>
                  View & Apply →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Job detail modal */}
      {selected && (
        <div className="modal-overlay" onClick={() => { setSelected(null); setMsg(null); }}>
          <div className="modal fade-up" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => { setSelected(null); setMsg(null); }}>✕</button>

            <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap' }}>
              <StatusPill status={JobStatus[Number(selected.status)]} />
              <span className={`pill ${Number(selected.requiredLevel)===2?'pill-purple':Number(selected.requiredLevel)===1?'pill-gold':'pill-teal'}`}>
                {SkillLevelLabel[Number(selected.requiredLevel)]}
              </span>
            </div>

            <h2 style={{ fontSize:22, marginBottom:10 }}>{selected.title}</h2>

            <div style={{ display:'flex', gap:18, flexWrap:'wrap', marginBottom:20, fontSize:13, color:'var(--t1)' }}>
              <span>🎯 {selected.requiredSkill}</span>
              <span>👤 Client: <span style={{ fontFamily:'var(--fm)' }}>{shortAddr(selected.client)}</span></span>
              <span>📋 Job #{Number(selected.id)}</span>
            </div>

            <div style={{ background:'var(--bg3)', borderRadius:'var(--r)', padding:20, marginBottom:20 }}>
              <div style={{ fontSize:11, color:'var(--t2)', textTransform:'uppercase', letterSpacing:'.06em', fontWeight:700, marginBottom:4 }}>
                Escrow Payment
              </div>
              <div style={{ fontSize:34, fontWeight:800, color:'var(--green)', fontFamily:'var(--fh)' }}>
                {formatEth(selected.payment)} ETH
              </div>
              <div style={{ fontSize:13, color:'var(--t2)', marginTop:4 }}>
                Locked in smart contract · Released when client + supervisor both approve
              </div>
            </div>

            <p style={{ fontSize:15, color:'var(--t1)', lineHeight:1.7, marginBottom:20 }}>
              {selected.description}
            </p>

            {msg && <div className={`alert alert-${msg.t === 'error' ? 'error' : 'success'}`}>{msg.m}</div>}

            {!wallet.account ? (
              <button className="btn btn-brand btn-lg btn-full" onClick={wallet.connect}>
                🦊 Connect Wallet to Apply
              </button>
            ) : !isWorker ? (
              <>
                <div className="alert alert-warn">You must register as a worker before accepting jobs.</div>
                <button className="btn btn-lg btn-full" style={{ background:'var(--gold)', color:'#000' }}
                  onClick={() => { setSelected(null); setPage('worker'); }}>
                  Register as Worker First →
                </button>
              </>
            ) : (
              <div style={{ display:'flex', gap:10 }}>
                <button className="btn btn-brand btn-lg btn-full" disabled={loading}
                  onClick={() => handleAccept(selected)}>
                  {loading
                    ? <><span className="spin" />&nbsp;Confirm in MetaMask…</>
                    : `✋ Accept Job · Earn ${formatEth(selected.payment)} ETH`}
                </button>
                <button className="btn btn-outline btn-lg" onClick={() => setSelected(null)}>
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
