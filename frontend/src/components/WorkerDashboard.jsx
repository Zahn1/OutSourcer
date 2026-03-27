import { useState, useEffect, useCallback } from 'react';
import { useContract, JobStatus, SkillLevelLabel, formatEth, shortAddr } from '../hooks/useContract';
import StatusPill from './StatusPill';

const LEVELS = ['Beginner','Intermediate','Expert'];

export default function WorkerDashboard({ wallet }) {
  const { registerWorker, acceptJob, updateProgress, markComplete, raiseDispute,
          getAllJobs, getWorkerProfile, loading, txHash, error, clearFeedback } = useContract(wallet.provider);

  const [view,     setView]    = useState('browse');
  const [fetching, setFetching]= useState(false);
  const [allJobs,  setAllJobs] = useState([]);
  const [profile,  setProfile] = useState(null);
  const [msg,      setMsg]     = useState(null);
  const [regForm,  setRegForm] = useState({ name:'', skill:'', level:'1', education:'' });
  const [progress, setProgress]= useState({});

  const myJobs  = allJobs.filter(j => j.worker?.toLowerCase() === wallet.account?.toLowerCase());
  const openJobs= allJobs.filter(j => JobStatus[Number(j.status)] === 'OPEN');

  const load = useCallback(async () => {
    setFetching(true);
    try {
      const [jobs, prof] = await Promise.all([getAllJobs(), getWorkerProfile(wallet.account)]);
      setAllJobs(jobs);
      setProfile(prof);
    } catch { /* contract not deployed yet */ }
  }, [getAllJobs, getWorkerProfile, wallet.account]);

  useEffect(() => { load(); }, [load]);

  const handleRegister = async () => {
    if (!regForm.name || !regForm.skill) { setMsg({ t:'error', m:'Name and skill are required.' }); return; }
    clearFeedback(); setMsg(null);
    try {
      await registerWorker(regForm.name, regForm.skill, Number(regForm.level), regForm.education);
      setMsg({ t:'success', m:'✅ Registered as a worker on-chain!' });
      await load();
      setView('browse');
    } catch(e) { setMsg({ t:'error', m: e?.reason || e?.message || 'Transaction failed' }); }
  };

  const handleAccept = async (jobId) => {
    clearFeedback(); setMsg(null);
    try {
      await acceptJob(jobId);
      setMsg({ t:'success', m:'✅ Job accepted! Start working and log your progress.' });
      await load();
      setView('my-work');
    } catch(e) { setMsg({ t:'error', m: e?.reason || e?.message || 'Transaction failed' }); }
  };

  const handleProgress = async (jobId) => {
    if (!progress[jobId]) return;
    clearFeedback(); setMsg(null);
    try {
      await updateProgress(jobId, progress[jobId]);
      setProgress(p => ({ ...p, [jobId]:'' }));
      setMsg({ t:'success', m:'Progress logged on-chain ✅' });
    } catch(e) { setMsg({ t:'error', m: e?.reason || e?.message || 'Transaction failed' }); }
  };

  const handleComplete = async (jobId) => {
    clearFeedback(); setMsg(null);
    try {
      await markComplete(jobId);
      setMsg({ t:'success', m:'✅ Job marked complete! Awaiting client and supervisor approval.' });
      await load();
    } catch(e) { setMsg({ t:'error', m: e?.reason || e?.message || 'Transaction failed' }); }
  };

  const handleDispute = async (jobId) => {
    clearFeedback(); setMsg(null);
    try {
      await raiseDispute(jobId);
      setMsg({ t:'success', m:'Dispute raised. Supervisor will resolve.' });
      await load();
    } catch(e) { setMsg({ t:'error', m: e?.reason || e?.message || 'Transaction failed' }); }
  };

  const isRegistered = profile?.isRegistered;

  const navItems = [
    { id:'browse',   icon:'🔍', label:'Browse Jobs'     },
    { id:'my-work',  icon:'🔧', label:'My Active Work'  },
    { id:'profile',  icon:'👤', label:'My Profile'      },
    { id:'earnings', icon:'💰', label:'Earnings'        },
  ];

  return (
    <div className="dash">
      {/* Sidebar */}
      <div className="dash-side">
        <div className="dash-side-card">
          <div style={{ textAlign:'center', marginBottom:18 }}>
            <div style={{ width:56, height:56, borderRadius:'50%', background:'linear-gradient(135deg,var(--teal),var(--green))', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, margin:'0 auto 12px' }}>🔧</div>
            <div style={{ fontWeight:700, fontSize:15 }}>Worker Account</div>
            <div style={{ fontFamily:'var(--fm)', fontSize:11, color:'var(--t1)', marginTop:4 }}>{wallet.shortAccount}</div>
            <div style={{ marginTop:10 }}>
              <span style={{
                fontSize:11, padding:'3px 12px', borderRadius:'var(--rf)', fontWeight:700,
                background: isRegistered ? 'var(--green-dim)' : 'var(--gold-dim)',
                color:      isRegistered ? 'var(--green)'     : 'var(--gold)',
                border:     `1px solid ${isRegistered ? 'rgba(16,185,129,.2)' : 'rgba(245,158,11,.2)'}`,
              }}>
                {isRegistered ? '✓ Verified Worker' : 'Not Registered'}
              </span>
            </div>
          </div>
          {navItems.map(n => (
            <button key={n.id} className={`dash-nav-btn ${view===n.id?'on':''}`} onClick={() => { setMsg(null); setView(n.id); }}>
              <span className="dash-nav-icon">{n.icon}</span>{n.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main content */}
      <div className="dash-main fade-up">
        {msg   && <div className={`alert alert-${msg.t==='error'?'error':'success'}`}>{msg.m}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        {txHash && <div className="alert alert-info" style={{ fontSize:12 }}>TX: <span style={{ fontFamily:'var(--fm)' }}>{txHash}</span></div>}

        {/* Browse Jobs */}
        {view === 'browse' && (
          <>
            <div className="dash-hd"><h2>Browse Open Jobs</h2><p>{openJobs.length} jobs available on-chain</p></div>
            {!isRegistered && (
              <div className="alert alert-warn">
                ⚠️ You need to register as a worker before you can accept jobs.{' '}
                <button className="btn btn-sm" style={{ background:'var(--gold)', color:'#000', marginLeft:8 }} onClick={() => setView('profile')}>
                  Register Now →
                </button>
              </div>
            )}
            {openJobs.length === 0 ? (
              <div className="job-card" style={{ textAlign:'center', padding:'48px 24px' }}>
                <div style={{ fontSize:48, marginBottom:14 }}>🗂</div>
                <h3 style={{ marginBottom:8 }}>No open jobs right now</h3>
                <p style={{ color:'var(--t1)' }}>New jobs appear here once clients post them. Check back soon.</p>
                <button className="btn btn-ghost btn-sm" style={{ marginTop:16 }} onClick={load}>↻ Refresh</button>
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                {openJobs.map(job => {
                  const status = JobStatus[Number(job.status)];
                  return (
                    <div key={job.id.toString()} className="job-card">
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:16, marginBottom:10 }}>
                        <div style={{ flex:1 }}>
                          <div className="jc-title">{job.title}</div>
                          <div className="jc-meta">
                            <span className="jc-meta-item">🎯 <strong>{job.requiredSkill}</strong></span>
                            <span className="jc-meta-item">📊 <strong>{SkillLevelLabel[Number(job.requiredLevel)]}</strong></span>
                            <span className="jc-meta-item">👤 {shortAddr(job.client)}</span>
                          </div>
                        </div>
                        <div style={{ textAlign:'right', flexShrink:0 }}>
                          <div className="jc-pay">{formatEth(job.payment)} ETH <small>escrow</small></div>
                          <StatusPill status={status} />
                        </div>
                      </div>
                      <p style={{ fontSize:14, color:'var(--t1)', marginBottom:14, lineHeight:1.6 }}>{job.description}</p>
                      <button className="btn btn-brand btn-sm" disabled={!isRegistered || loading}
                        onClick={() => handleAccept(job.id)}>
                        {loading ? <><span className="spin" />&nbsp;Confirming…</> : '✋ Accept This Job'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* My Work */}
        {view === 'my-work' && (
          <>
            <div className="dash-hd"><h2>My Active Work</h2><p>{myJobs.length} jobs</p></div>
            {myJobs.length === 0 ? (
              <div className="job-card" style={{ textAlign:'center', padding:'48px 24px' }}>
                <div style={{ fontSize:48, marginBottom:14 }}>🔧</div>
                <h3 style={{ marginBottom:8 }}>No active jobs</h3>
                <p style={{ color:'var(--t1)', marginBottom:20 }}>Accept a job from Browse Jobs to get started</p>
                <button className="btn btn-brand" onClick={() => setView('browse')}>Browse Jobs →</button>
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                {myJobs.map(job => {
                  const status = JobStatus[Number(job.status)];
                  return (
                    <div key={job.id.toString()} className="job-card">
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:16, marginBottom:10 }}>
                        <div>
                          <div className="jc-title">{job.title}</div>
                          <div className="jc-meta">
                            <span className="jc-meta-item">💰 <strong>{formatEth(job.payment)} ETH</strong></span>
                            <span className="jc-meta-item">🎯 {job.requiredSkill}</span>
                          </div>
                        </div>
                        <StatusPill status={status} />
                      </div>

                      {status === 'IN_PROGRESS' && (
                        <div style={{ display:'flex', flexDirection:'column', gap:10, marginTop:10 }}>
                          <div style={{ display:'flex', gap:8 }}>
                            <input className="inp" style={{ flex:1 }} placeholder="Log a progress update on-chain…"
                              value={progress[job.id] || ''} onChange={e => setProgress(p => ({ ...p, [job.id]:e.target.value }))} />
                            <button className="btn btn-outline btn-sm" disabled={loading || !progress[job.id]}
                              onClick={() => handleProgress(job.id)}>
                              {loading ? <span className="spin" /> : 'Log'}
                            </button>
                          </div>
                          <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                            <button className="btn btn-success btn-sm" disabled={loading} onClick={() => handleComplete(job.id)}>
                              ✅ Mark Complete
                            </button>
                            <button className="btn btn-danger btn-sm" disabled={loading} onClick={() => handleDispute(job.id)}>
                              ⚠️ Raise Dispute
                            </button>
                          </div>
                        </div>
                      )}
                      {status === 'COMPLETED' && (
                        <p style={{ fontSize:13, color:'var(--teal)', marginTop:10 }}>✅ Work submitted — awaiting client and supervisor approval</p>
                      )}
                      {status === 'PAID' && (
                        <p style={{ fontSize:14, color:'var(--green)', fontWeight:700, marginTop:10 }}>💰 Payment received! {formatEth(job.payment)} ETH sent to your wallet.</p>
                      )}
                      {status === 'DISPUTED' && (
                        <p style={{ fontSize:13, color:'var(--red)', marginTop:10 }}>⚠️ Dispute raised — supervisor will review and resolve</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Profile */}
        {view === 'profile' && (
          <>
            <div className="dash-hd"><h2>Worker Profile</h2><p>Your on-chain credentials</p></div>
            {isRegistered ? (
              <div className="form-card">
                <div style={{ display:'flex', gap:18, alignItems:'center', marginBottom:24 }}>
                  <div style={{ width:68, height:68, borderRadius:'50%', background:'linear-gradient(135deg,var(--brand),var(--teal))', display:'flex', alignItems:'center', justifyContent:'center', fontSize:26, fontFamily:'var(--fh)', fontWeight:800, color:'#000', flexShrink:0 }}>
                    {profile.name?.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <h3 style={{ fontSize:20, margin:0, marginBottom:6 }}>{profile.name}</h3>
                    <div style={{ color:'var(--brand2)', marginBottom:6 }}>{profile.skill}</div>
                    <span className="pill pill-green">✓ Verified On-Chain</span>
                  </div>
                </div>
                <div className="grid3">
                  {[
                    ['Education',  profile.education || '—'],
                    ['Level',      LEVELS[Number(profile.level)] || '—'],
                    ['Reputation', `${Number(profile.reputation)}/100`],
                    ['Jobs Done',  Number(profile.completedJobs).toString()],
                    ['Wallet',     shortAddr(wallet.account)],
                  ].map(([l,v]) => (
                    <div key={l} style={{ background:'var(--bg3)', borderRadius:'var(--r)', padding:16 }}>
                      <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'.06em', color:'var(--t2)', marginBottom:6 }}>{l}</div>
                      <div style={{ fontSize:15, fontWeight:700 }}>{v}</div>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop:20 }}>
                  <div style={{ fontSize:12, color:'var(--t2)', marginBottom:8 }}>Reputation Score</div>
                  <div style={{ height:6, background:'var(--bg4)', borderRadius:'var(--rf)', overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${Number(profile.reputation)}%`, background:'linear-gradient(90deg,var(--brand),var(--teal))', borderRadius:'var(--rf)', transition:'width .5s ease' }} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="form-card">
                <h3>Register as a Worker</h3>
                <div className="grid2">
                  <div className="field">
                    <label>Full Name</label>
                    <input className="inp" placeholder="Your full name"
                      value={regForm.name} onChange={e => setRegForm(p => ({ ...p, name:e.target.value }))} />
                  </div>
                  <div className="field">
                    <label>Primary Skill</label>
                    <input className="inp" placeholder="e.g. Smart Contract Development"
                      value={regForm.skill} onChange={e => setRegForm(p => ({ ...p, skill:e.target.value }))} />
                  </div>
                </div>
                <div className="grid2">
                  <div className="field">
                    <label>Skill Level</label>
                    <select className="sel" value={regForm.level} onChange={e => setRegForm(p => ({ ...p, level:e.target.value }))}>
                      <option value="0">Beginner</option>
                      <option value="1">Intermediate</option>
                      <option value="2">Expert</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Education / Qualification</label>
                    <input className="inp" placeholder="e.g. BSc Computer Science"
                      value={regForm.education} onChange={e => setRegForm(p => ({ ...p, education:e.target.value }))} />
                  </div>
                </div>
                <button className="btn btn-brand btn-lg btn-full" onClick={handleRegister} disabled={loading}>
                  {loading ? <><span className="spin" />&nbsp;Writing to blockchain…</> : '🔧 Register as Worker'}
                </button>
              </div>
            )}
          </>
        )}

        {/* Earnings */}
        {view === 'earnings' && (
          <>
            <div className="dash-hd" style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div><h2>Earnings</h2><p>On-chain payment history</p></div>
              <button className="btn btn-ghost btn-sm" onClick={load} disabled={fetching}>↻ Refresh</button>
            </div>

            {/* Wallet balance card */}
            <div style={{ background:'linear-gradient(135deg,rgba(16,185,129,.15) 0%,rgba(20,184,166,.08) 100%)', border:'1px solid rgba(16,185,129,.25)', borderRadius:'var(--rxl)', padding:28 }}>
              <div style={{ fontSize:12, fontWeight:700, textTransform:'uppercase', letterSpacing:'.06em', color:'var(--green)', marginBottom:8 }}>
                💰 Current Wallet Balance
              </div>
              <div style={{ fontFamily:'var(--fh)', fontSize:42, fontWeight:800, color:'var(--green)', marginBottom:4 }}>
                {wallet.balance} ETH
              </div>
              <div style={{ fontSize:13, color:'var(--t1)', fontFamily:'var(--fm)' }}>{wallet.account}</div>
            </div>

            <div className="stats-row" style={{ gridTemplateColumns:'repeat(3,1fr)' }}>
              {[
                { val: myJobs.filter(j => JobStatus[Number(j.status)] === 'PAID').reduce((a,j) => a + parseFloat(formatEth(j.payment)||0), 0).toFixed(3) + ' ETH', lbl:'Total Earned' },
                { val: myJobs.filter(j => JobStatus[Number(j.status)] === 'PAID').length, lbl:'Jobs Completed' },
                { val: profile ? `${Number(profile.reputation)}/100` : '50/100', lbl:'Reputation Score' },
              ].map(s => (
                <div key={s.lbl} className="stat-mini">
                  <div className="stat-mini-val" style={{ color:'var(--green)' }}>{s.val}</div>
                  <div className="stat-mini-lbl">{s.lbl}</div>
                </div>
              ))}
            </div>

            {myJobs.filter(j => JobStatus[Number(j.status)] === 'PAID').length === 0 ? (
              <div className="job-card" style={{ textAlign:'center', padding:'48px 24px' }}>
                <div style={{ fontSize:48, marginBottom:14 }}>💰</div>
                <h3 style={{ marginBottom:8 }}>No completed jobs yet</h3>
                <p style={{ color:'var(--t1)' }}>
                  {myJobs.length > 0
                    ? 'You have active jobs — complete them to earn ETH.'
                    : 'Accept and complete jobs to start earning ETH on-chain.'}
                </p>
                <button className="btn btn-ghost btn-sm" style={{ marginTop:16 }} onClick={load}>↻ Refresh</button>
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                {myJobs.filter(j => JobStatus[Number(j.status)] === 'PAID').map(job => (
                  <div key={job.id.toString()} className="job-card">
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <div>
                        <div className="jc-title" style={{ marginBottom:4 }}>{job.title}</div>
                        <div style={{ fontSize:13, color:'var(--t1)', marginBottom:8 }}>Job #{Number(job.id)} · Client: {shortAddr(job.client)}</div>
                        <span className="pill pill-green">✅ PAID</span>
                      </div>
                      <div style={{ textAlign:'right' }}>
                        <div style={{ fontFamily:'var(--fh)', fontSize:26, fontWeight:800, color:'var(--green)' }}>
                          +{formatEth(job.payment)} ETH
                        </div>
                        <div style={{ fontSize:12, color:'var(--t2)', marginTop:4 }}>
                          2% fee deducted · Net: {(parseFloat(formatEth(job.payment)) * 0.98).toFixed(4)} ETH
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
