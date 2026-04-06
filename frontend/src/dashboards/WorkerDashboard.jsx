import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useContract, JobStatus, SkillLevelLabel, formatEth, shortAddr } from '../hooks/useContract';
import { useWallet } from '../hooks/useWallet';

const C = { accent:'#0d9488', accent2:'#14b8a6', bg:'#030f0e', bg2:'#061412', bg3:'rgba(13,148,136,0.08)', border:'rgba(13,148,136,0.2)', text:'#ccfbf1', muted:'rgba(204,251,241,0.5)' };

export default function WorkerDashboard() {
  const { user, logout }  = useAuth();
  const wallet            = useWallet();
  const { registerWorker, acceptJob, updateProgress, markComplete, raiseDispute,
          getAllJobs, getWorkerProfile, loading, txHash, error, clearFeedback } = useContract(wallet.provider);

  const [view,    setView]    = useState('browse');
  const [allJobs, setAllJobs] = useState([]);
  const [profile, setProfile] = useState(null);
  const [msg,     setMsg]     = useState(null);
  const [progress,setProgress]= useState({});
  const [regForm, setRegForm] = useState({ name:'', skill:'', level:'1', education:'' });

  const myJobs   = allJobs.filter(j => j.worker?.toLowerCase() === wallet.account?.toLowerCase());
  const openJobs = allJobs.filter(j => JobStatus[Number(j.status)] === 'OPEN');

  const load = useCallback(async () => {
    try { const [jobs,prof] = await Promise.all([getAllJobs(), getWorkerProfile(wallet.account)]); setAllJobs(jobs); setProfile(prof); } catch {}
  }, [getAllJobs, getWorkerProfile, wallet.account]);

  useEffect(() => { load(); }, [load]);

  const handleRegister = async () => {
    if (!regForm.name || !regForm.skill) { setMsg({ t:'error', m:'Name and skill required.' }); return; }
    try { await registerWorker(regForm.name, regForm.skill, Number(regForm.level), regForm.education); setMsg({ t:'ok', m:'✅ Registered on-chain!' }); await load(); setView('browse'); }
    catch (e) { setMsg({ t:'error', m:e?.reason||e?.message }); }
  };

  const handleAccept = async (jobId) => {
    try { await acceptJob(jobId); setMsg({ t:'ok', m:'✅ Job accepted!' }); await load(); setView('work'); }
    catch (e) { setMsg({ t:'error', m:e?.reason||e?.message }); }
  };

  const isReg = profile?.isRegistered;
  const nav = [{ id:'browse',icon:'🔍',label:'Find Work'},{ id:'work',icon:'⚡',label:'Active Jobs'},{ id:'profile',icon:'👤',label:'Profile'},{ id:'earnings',icon:'💰',label:'Earnings'}];

  return (
    <div style={{ minHeight:'100vh', background:C.bg, color:C.text, display:'flex' }}>
      {/* Sidebar */}
      <div style={{ width:240, flexShrink:0, background:C.bg2, borderRight:`1px solid ${C.border}`, display:'flex', flexDirection:'column', padding:'24px 16px', position:'sticky', top:0, height:'100vh' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:32, paddingLeft:8 }}>
          <div style={{ width:30, height:30, borderRadius:8, background:`linear-gradient(135deg,${C.accent},${C.accent2})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14 }}>⛓</div>
          <span style={{ fontWeight:800, fontSize:16, color:'#fff' }}>OutSourcer</span>
        </div>
        <div style={{ textAlign:'center', padding:'16px 0 24px', borderBottom:`1px solid ${C.border}`, marginBottom:20 }}>
          <img src={user?.photoURL} alt="" style={{ width:52, height:52, borderRadius:'50%', border:`2px solid ${C.accent}`, marginBottom:10 }} />
          <div style={{ fontWeight:700, fontSize:14, color:'#fff', marginBottom:4 }}>{user?.displayName}</div>
          <div style={{ fontSize:11, color:C.muted, marginBottom:10 }}>{wallet.shortAccount||'No wallet'}</div>
          <span style={{ fontSize:11, padding:'3px 10px', borderRadius:20, fontWeight:700, background:isReg?C.bg3:'rgba(245,158,11,0.1)', color:isReg?C.accent:'#f59e0b', border:`1px solid ${isReg?C.border:'rgba(245,158,11,0.3)'}` }}>{isReg?'✓ Verified Worker':'Not Registered'}</span>
        </div>
        {nav.map(n => (
          <button key={n.id} onClick={() => { setMsg(null); setView(n.id); }} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:8, marginBottom:4, cursor:'pointer', fontSize:14, fontWeight:600, background:view===n.id?C.bg3:'transparent', color:view===n.id?C.accent2:C.muted, border:view===n.id?`1px solid ${C.border}`:'1px solid transparent' }}>
            <span>{n.icon}</span>{n.label}
          </button>
        ))}
        <div style={{ flex:1 }} />
        <button onClick={logout} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:8, cursor:'pointer', fontSize:13, background:'transparent', color:'rgba(255,255,255,0.3)', border:'1px solid transparent' }}>🚪 Sign out</button>
      </div>

      {/* Main */}
      <div style={{ flex:1, padding:32, overflowY:'auto' }}>
        {msg   && <Alert msg={msg} onClose={() => setMsg(null)} accent={C.accent} />}
        {error && <Alert msg={{ t:'error', m:error }} onClose={clearFeedback} accent={C.accent} />}
        {txHash && <div style={{ fontSize:12, padding:'8px 14px', borderRadius:8, background:C.bg3, border:`1px solid ${C.border}`, marginBottom:16, color:C.muted }}>TX: {txHash}</div>}

        {/* Wallet connect prompt */}
        {!wallet.account && (
          <div style={{ background:'rgba(245,158,11,0.08)', border:'1px solid rgba(245,158,11,0.3)', borderRadius:12, padding:'16px 20px', marginBottom:20, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <span style={{ color:'#f59e0b', fontSize:14 }}>⚠️ Connect MetaMask to interact with the blockchain</span>
            <button onClick={wallet.connect} style={{ padding:'8px 16px', borderRadius:8, background:'#f59e0b', color:'#000', border:'none', fontWeight:700, cursor:'pointer', fontSize:13 }}>Connect Wallet</button>
          </div>
        )}
        {wallet.account && !wallet.isCorrectNetwork && (
          <div style={{ background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.3)', borderRadius:12, padding:'16px 20px', marginBottom:20, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <span style={{ color:'#ef4444', fontSize:14 }}>⚠️ Wrong network — switch to Hardhat Local (Chain ID 1337)</span>
            <button onClick={wallet.switchNetwork} style={{ padding:'8px 16px', borderRadius:8, background:'#ef4444', color:'#fff', border:'none', fontWeight:700, cursor:'pointer', fontSize:13 }}>Switch Network</button>
          </div>
        )}

        {view==='browse' && (
          <Section title="Find Work" sub={`${openJobs.length} open jobs on-chain`}>
            {!isReg && <Banner text="Register as a worker to accept jobs" btnText="Register →" onBtn={() => setView('profile')} color="#f59e0b" />}
            {openJobs.length===0 ? <Empty icon="🗂" title="No open jobs" sub="Check back soon" /> : openJobs.map(job => (
              <JobCard key={job.id.toString()} job={job} C={C}>
                <button onClick={() => handleAccept(job.id)} disabled={!isReg||loading} style={Btn(C.accent)}>{loading?'⏳ Confirming…':'✋ Accept Job'}</button>
              </JobCard>
            ))}
          </Section>
        )}

        {view==='work' && (
          <Section title="Active Jobs" sub={`${myJobs.length} jobs`}>
            {myJobs.length===0 ? <Empty icon="⚡" title="No active jobs" sub="Accept a job to get started"><button onClick={() => setView('browse')} style={Btn(C.accent)}>Browse Jobs →</button></Empty>
            : myJobs.map(job => {
              const status = JobStatus[Number(job.status)];
              return (
                <JobCard key={job.id.toString()} job={job} C={C}>
                  {status==='IN_PROGRESS' && (
                    <div style={{ display:'flex', flexDirection:'column', gap:8, marginTop:10 }}>
                      <div style={{ display:'flex', gap:8 }}>
                        <input style={Inp(C)} placeholder="Log progress on-chain…" value={progress[job.id]||''} onChange={e => setProgress(p => ({ ...p, [job.id]:e.target.value }))} />
                        <button style={Btn(C.accent,true)} onClick={() => updateProgress(job.id, progress[job.id])}>Log</button>
                      </div>
                      <div style={{ display:'flex', gap:8 }}>
                        <button style={Btn('#10b981')} onClick={() => markComplete(job.id)}>✅ Mark Complete</button>
                        <button style={Btn('#ef4444')} onClick={() => raiseDispute(job.id)}>⚠️ Dispute</button>
                      </div>
                    </div>
                  )}
                  {status==='COMPLETED' && <p style={{ fontSize:13, color:C.accent, marginTop:10, fontWeight:600 }}>✅ Awaiting client & supervisor approval</p>}
                  {status==='PAID'      && <p style={{ fontSize:13, color:'#10b981', marginTop:10, fontWeight:700 }}>💰 Paid! {formatEth(job.payment)} ETH received</p>}
                  {status==='DISPUTED'  && <p style={{ fontSize:13, color:'#ef4444', marginTop:10 }}>⚠️ Dispute raised — platform will resolve</p>}
                </JobCard>
              );
            })}
          </Section>
        )}

        {view==='profile' && (
          <Section title="Worker Profile" sub="Your on-chain credentials">
            {isReg ? (
              <div style={{ background:C.bg3, border:`1px solid ${C.border}`, borderRadius:16, padding:28 }}>
                <div style={{ display:'flex', gap:16, alignItems:'center', marginBottom:24 }}>
                  <div style={{ width:64, height:64, borderRadius:'50%', background:`linear-gradient(135deg,${C.accent},${C.accent2})`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:24, fontWeight:800, color:'#000' }}>{profile.name?.split(' ').map(n=>n[0]).join('')}</div>
                  <div><h3 style={{ color:'#fff', margin:0, marginBottom:4 }}>{profile.name}</h3><div style={{ color:C.accent2, marginBottom:8 }}>{profile.skill}</div></div>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:12 }}>
                  {[['Education',profile.education],['Level',SkillLevelLabel[Number(profile.level)]],['Reputation',`${Number(profile.reputation)}/100`],['Jobs Done',Number(profile.completedJobs)]].map(([l,v]) => (
                    <div key={l} style={{ background:C.bg2, border:`1px solid ${C.border}`, borderRadius:10, padding:'14px 16px' }}><div style={{ fontSize:11, fontWeight:700, letterSpacing:'.06em', color:'rgba(255,255,255,0.3)', marginBottom:6, textTransform:'uppercase' }}>{l}</div><div style={{ fontSize:18, fontWeight:800, color:C.accent }}>{v}</div></div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ background:C.bg3, border:`1px solid ${C.border}`, borderRadius:16, padding:28 }}>
                <h3 style={{ color:'#fff', marginBottom:20 }}>Register as a Worker</h3>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
                  {[['Full Name','name','Your name'],['Primary Skill','skill','e.g. Solidity']].map(([l,k,p]) => (
                    <div key={k}><label style={{ fontSize:12, color:C.muted, marginBottom:6, display:'block' }}>{l}</label><input style={Inp(C)} placeholder={p} value={regForm[k]} onChange={e => setRegForm(r => ({ ...r, [k]:e.target.value }))} /></div>
                  ))}
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:20 }}>
                  <div><label style={{ fontSize:12, color:C.muted, marginBottom:6, display:'block' }}>Skill Level</label><select style={Inp(C)} value={regForm.level} onChange={e => setRegForm(r => ({ ...r, level:e.target.value }))}><option value="0">Beginner</option><option value="1">Intermediate</option><option value="2">Expert</option></select></div>
                  <div><label style={{ fontSize:12, color:C.muted, marginBottom:6, display:'block' }}>Education</label><input style={Inp(C)} placeholder="e.g. BSc CS" value={regForm.education} onChange={e => setRegForm(r => ({ ...r, education:e.target.value }))} /></div>
                </div>
                <button style={{ ...Btn(C.accent), width:'100%', padding:13 }} onClick={handleRegister} disabled={loading}>{loading?'⏳ Writing to blockchain…':'🔧 Register as Worker'}</button>
              </div>
            )}
          </Section>
        )}

        {view==='earnings' && (
          <Section title="Earnings" sub="On-chain payment history">
            <div style={{ background:`linear-gradient(135deg,rgba(13,148,136,.2),rgba(20,184,166,.1))`, border:`1px solid ${C.border}`, borderRadius:16, padding:28, marginBottom:20 }}>
              <div style={{ fontSize:12, fontWeight:700, letterSpacing:'.08em', color:C.accent, marginBottom:8 }}>WALLET BALANCE</div>
              <div style={{ fontSize:42, fontWeight:900, color:C.accent2 }}>{wallet.balance} ETH</div>
              <div style={{ fontSize:12, color:C.muted, marginTop:4, fontFamily:'monospace' }}>{wallet.account||'—'}</div>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
              {[
                { v:myJobs.filter(j=>JobStatus[Number(j.status)]==='PAID').reduce((a,j)=>a+parseFloat(formatEth(j.payment)||0),0).toFixed(3)+' ETH', l:'Total Earned' },
                { v:myJobs.filter(j=>JobStatus[Number(j.status)]==='PAID').length, l:'Jobs Completed' },
                { v:profile?`${Number(profile.reputation)}/100`:'—', l:'Reputation' },
              ].map(s => <div key={s.l} style={{ background:C.bg3, border:`1px solid ${C.border}`, borderRadius:10, padding:'14px 16px' }}><div style={{ fontSize:11, fontWeight:700, color:'rgba(255,255,255,0.3)', marginBottom:6, textTransform:'uppercase', letterSpacing:'.06em' }}>{s.l}</div><div style={{ fontSize:18, fontWeight:800, color:C.accent }}>{s.v}</div></div>)}
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}

const Section = ({ title, sub, children }) => <div><div style={{ marginBottom:24 }}><h2 style={{ color:'#fff', fontSize:22, marginBottom:4 }}>{title}</h2><p style={{ color:'rgba(255,255,255,0.4)', fontSize:14 }}>{sub}</p></div><div style={{ display:'flex', flexDirection:'column', gap:14 }}>{children}</div></div>;
const Alert   = ({ msg, onClose, accent }) => { const c = msg.t==='error'?'#ef4444':msg.t==='ok'?'#10b981':accent; return <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'12px 16px', borderRadius:10, background:`${c}18`, border:`1px solid ${c}44`, marginBottom:16, fontSize:14, color:c }}>{msg.m}<button onClick={onClose} style={{ background:'none', border:'none', color:c, cursor:'pointer', fontSize:16 }}>×</button></div>; };
const JobCard = ({ job, C, children }) => <div style={{ background:C.bg3, border:`1px solid ${C.border}`, borderRadius:14, padding:20 }}><div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10 }}><div><div style={{ fontWeight:700, fontSize:16, color:'#fff', marginBottom:6 }}>{job.title}</div><div style={{ display:'flex', gap:10, fontSize:13, color:'rgba(255,255,255,0.5)' }}><span>🎯 {job.requiredSkill}</span><span>📊 {SkillLevelLabel[Number(job.requiredLevel)]}</span></div></div><div style={{ textAlign:'right' }}><div style={{ fontWeight:800, color:C.accent, fontSize:18 }}>{formatEth(job.payment)} ETH</div><div style={{ fontSize:11, color:'rgba(255,255,255,0.3)', marginTop:4 }}>{JobStatus[Number(job.status)]}</div></div></div>{children}</div>;
const Empty   = ({ icon, title, sub, children }) => <div style={{ textAlign:'center', padding:'48px 24px', background:'rgba(255,255,255,0.02)', borderRadius:14, border:'1px solid rgba(255,255,255,0.06)' }}><div style={{ fontSize:48, marginBottom:14 }}>{icon}</div><h3 style={{ color:'#fff', marginBottom:8 }}>{title}</h3><p style={{ color:'rgba(255,255,255,0.4)', marginBottom:children?20:0 }}>{sub}</p>{children}</div>;
const Banner  = ({ text, btnText, onBtn, color }) => <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'12px 16px', borderRadius:10, background:`${color}18`, border:`1px solid ${color}33`, marginBottom:4 }}><span style={{ fontSize:14, color }}>{text}</span><button onClick={onBtn} style={{ fontSize:13, padding:'6px 14px', borderRadius:6, background:color, color:'#000', border:'none', fontWeight:700, cursor:'pointer' }}>{btnText}</button></div>;
const Btn     = (color, small) => ({ padding:small?'8px 14px':'10px 18px', borderRadius:8, fontSize:small?13:14, fontWeight:700, background:color, color:'#fff', border:'none', cursor:'pointer' });
const Inp     = (C) => ({ width:'100%', padding:'10px 12px', borderRadius:8, fontSize:14, background:'rgba(255,255,255,0.05)', border:`1px solid ${C.border}`, color:'#fff', outline:'none', boxSizing:'border-box' });
