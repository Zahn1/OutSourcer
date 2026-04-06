import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useContract, JobStatus, formatEth, shortAddr } from '../hooks/useContract';
import { useWallet } from '../hooks/useWallet';
import { parseIPFSFromLog } from '../hooks/ipfs';
import AccountPicker from '../components/AccountPicker';

const C = { accent:'#3b82f6', accent2:'#60a5fa', bg:'#030a14', bg2:'#060f1e', bg3:'rgba(59,130,246,0.08)', border:'rgba(59,130,246,0.2)', text:'#dbeafe', muted:'rgba(219,234,254,0.5)' };
const SC = { OPEN:'#f59e0b', ACCEPTED:'#3b82f6', IN_PROGRESS:'#8b5cf6', COMPLETED:'#10b981', PAID:'#6b7280', DISPUTED:'#ef4444', CANCELLED:'#374151' };

export default function ClientDashboard() {
  const { user, logout } = useAuth();
  const wallet = useWallet();
  const { postJob, assignSupervisor, clientApprove, cancelJob, raiseDispute,
          getAllJobs, getProgressLogs, loading } = useContract(wallet.provider);

  const [view, setView]         = useState('jobs');
  const [allJobs, setAllJobs]   = useState([]);
  const [msg, setMsg]           = useState(null);
  const [form, setForm]         = useState({ title:'', description:'', skill:'', level:'1', payment:'' });
  const [supAddr, setSupAddr]   = useState({});
  const [jobLogs, setJobLogs]   = useState({});
  const [showLogs, setShowLogs] = useState({});

  // Restore wallet account from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('walletAccount');
    if (saved && !wallet.account && window.ethereum) {
      wallet.connect();
    }
  }, []); // eslint-disable-line

  // Save wallet account to localStorage whenever it changes
  useEffect(() => {
    if (wallet.account) localStorage.setItem('walletAccount', wallet.account);
  }, [wallet.account]);

  const myJobs   = allJobs.filter(j => j.client?.toLowerCase() === wallet.account?.toLowerCase());
  const byStatus = s => myJobs.filter(j => JobStatus[Number(j.status)] === s);

  const load = useCallback(async () => {
    try { setAllJobs(await getAllJobs()); } catch {}
  }, [getAllJobs]);

  useEffect(() => { load(); }, [load]);

  const toggleLogs = async (jobId) => {
    const k = jobId.toString();
    if (showLogs[k]) { setShowLogs(s => ({ ...s, [k]:false })); return; }
    try {
      const logs = await getProgressLogs(jobId);
      setJobLogs(l => ({ ...l, [k]:logs }));
      setShowLogs(s => ({ ...s, [k]:true }));
    } catch {}
  };

  const handlePost = async () => {
    if (!form.title || !form.payment) { setMsg({ t:'error', m:'Title and payment required.' }); return; }
    if (!wallet.account) { setMsg({ t:'error', m:'Connect your wallet first.' }); return; }
    try {
      await postJob(form.title, form.description, form.skill, Number(form.level), form.payment);
      setMsg({ t:'ok', m:'Job posted! ETH locked in escrow.' });
      setForm({ title:'', description:'', skill:'', level:'1', payment:'' });
      await load(); setView('jobs');
    } catch (e) { setMsg({ t:'error', m:e?.reason||e?.message }); }
  };

  const handleAssign = async (jobId) => {
    const addr = supAddr[jobId.toString()]; if (!addr) return;
    try { await assignSupervisor(jobId, addr); setMsg({ t:'ok', m:'Supervisor assigned.' }); await load(); }
    catch (e) { setMsg({ t:'error', m:e?.reason||e?.message }); }
  };

  const handleApprove = async (jobId) => {
    try { await clientApprove(jobId); setMsg({ t:'ok', m:'Approved!' }); await load(); }
    catch (e) { setMsg({ t:'error', m:e?.reason||e?.message }); }
  };

  const handleCancel = async (jobId) => {
    try { await cancelJob(jobId); setMsg({ t:'ok', m:'Cancelled and refunded.' }); await load(); }
    catch (e) { setMsg({ t:'error', m:e?.reason||e?.message }); }
  };

  const pipeline = [
    { key:'OPEN',        label:'Open',        color:'#f59e0b', count:byStatus('OPEN').length        },
    { key:'ACCEPTED',    label:'Accepted',    color:C.accent,  count:byStatus('ACCEPTED').length    },
    { key:'IN_PROGRESS', label:'In Progress', color:'#8b5cf6', count:byStatus('IN_PROGRESS').length },
    { key:'COMPLETED',   label:'Completed',   color:'#10b981', count:byStatus('COMPLETED').length   },
    { key:'PAID',        label:'Paid',        color:'#6b7280', count:byStatus('PAID').length        },
  ];

  const nav = [
    { id:'jobs',  icon:'📋', label:'My Jobs'  },
    { id:'post',  icon:'➕', label:'Post Job' },
    { id:'spend', icon:'📊', label:'Spending' },
  ];

  return (
    <>
      {wallet.picking && (
        <AccountPicker accounts={wallet.allAccounts} provider={wallet.provider} onSelect={wallet.selectAccount} />
      )}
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
            <div style={{ fontSize:11, color:C.muted, marginBottom:6 }}>{wallet.shortAccount||'No wallet connected'}</div>
            <button onClick={() => wallet.connect()} style={{ fontSize:10, padding:'3px 10px', borderRadius:20, background:'rgba(255,255,255,0.05)', color:C.muted, border:`1px solid ${C.border}`, cursor:'pointer', marginBottom:6 }}>
              {wallet.account ? 'Switch Account' : 'Connect Wallet'}
            </button>
            <div>
              <span style={{ fontSize:11, padding:'3px 10px', borderRadius:20, fontWeight:700, background:C.bg3, color:C.accent2, border:`1px solid ${C.border}` }}>
                Job Offerer
              </span>
            </div>
          </div>
          {nav.map(n => (
            <button key={n.id} onClick={() => { setMsg(null); setView(n.id); }} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:8, marginBottom:4, cursor:'pointer', fontSize:14, fontWeight:600, background:view===n.id?C.bg3:'transparent', color:view===n.id?C.accent2:C.muted, border:view===n.id?`1px solid ${C.border}`:'1px solid transparent' }}>
              <span>{n.icon}</span>{n.label}
            </button>
          ))}
          <div style={{ flex:1 }} />
          <button onClick={logout} style={{ padding:'10px 12px', borderRadius:8, cursor:'pointer', fontSize:13, background:'transparent', color:'rgba(255,255,255,0.3)', border:'1px solid transparent' }}>
            Sign out
          </button>
        </div>

        {/* Main */}
        <div style={{ flex:1, padding:32, overflowY:'auto' }}>
          {msg && <Alert msg={msg} onClose={() => setMsg(null)} accent={C.accent} />}
          {!wallet.account && (
            <Banner text="Connect your MetaMask wallet to post jobs" btnText="Connect Wallet" onBtn={() => wallet.connect()} color="#f59e0b" />
          )}
          {wallet.account && !wallet.isCorrectNetwork && (
            <Banner text="Wrong network — switch to Hardhat Local (Chain ID: 1337)" btnText="Switch Network" onBtn={wallet.switchNetwork} color="#ef4444" />
          )}

          {/* JOBS */}
          {view==='jobs' && (
            <div>
              <div style={{ marginBottom:24 }}>
                <h2 style={{ color:'#fff', fontSize:22, marginBottom:4 }}>Job Pipeline</h2>
                <p style={{ color:'rgba(255,255,255,0.4)', fontSize:14 }}>{myJobs.length} jobs posted</p>
              </div>
              <div style={{ display:'flex', gap:12, marginBottom:28, flexWrap:'wrap' }}>
                {pipeline.map(p => (
                  <div key={p.key} style={{ background:C.bg3, border:`1px solid ${C.border}`, borderRadius:10, padding:'12px 16px', display:'flex', alignItems:'center', gap:10 }}>
                    <div style={{ width:8, height:8, borderRadius:'50%', background:p.color }} />
                    <span style={{ fontSize:13, color:C.muted }}>{p.label}</span>
                    <span style={{ fontWeight:800, color:p.color, fontSize:16 }}>{p.count}</span>
                  </div>
                ))}
              </div>
              {myJobs.length===0 ? (
                <Empty icon="📋" title="No jobs yet" sub="Post your first job to get started">
                  <button onClick={() => setView('post')} style={Btn(C.accent)}>Post a Job</button>
                </Empty>
              ) : (
                <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                  {myJobs.map(job => {
                    const status = JobStatus[Number(job.status)];
                    const k      = job.id.toString();
                    const logs   = jobLogs[k] || [];
                    return (
                      <div key={k} style={{ background:C.bg3, border:`1px solid ${C.border}`, borderRadius:14, padding:20 }}>
                        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
                          <div>
                            <div style={{ fontWeight:700, fontSize:16, color:'#fff', marginBottom:6 }}>{job.title}</div>
                            <div style={{ display:'flex', gap:10, fontSize:13, color:C.muted, flexWrap:'wrap' }}>
                              <span>Skill: {job.requiredSkill || '—'}</span>
                              <span>Worker: {shortAddr(job.worker)}</span>
                              <span>Supervisor: {shortAddr(job.supervisor)}</span>
                            </div>
                          </div>
                          <div style={{ textAlign:'right' }}>
                            <div style={{ fontWeight:800, color:C.accent, fontSize:18 }}>{formatEth(job.payment)} ETH</div>
                            <span style={{ fontSize:11, padding:'3px 10px', borderRadius:20, fontWeight:700, color:SC[status]||'#fff', background:`${SC[status]||'#fff'}18`, border:`1px solid ${SC[status]||'#fff'}44`, marginTop:6, display:'inline-block' }}>
                              {status}
                            </span>
                          </div>
                        </div>

                        {['COMPLETED','APPROVED'].includes(status) && (
                          <div style={{ display:'flex', gap:8, marginBottom:12 }}>
                            {[['Client',job.clientApproved],['Supervisor',job.supervisorApproved]].map(([l,done]) => (
                              <span key={l} style={{ fontSize:11, padding:'3px 10px', borderRadius:20, fontWeight:700, background:done?'rgba(16,185,129,0.1)':C.bg3, color:done?'#10b981':C.muted, border:`1px solid ${done?'rgba(16,185,129,0.3)':C.border}` }}>
                                {done?'✓':'○'} {l}
                              </span>
                            ))}
                          </div>
                        )}

                        <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:8 }}>
                          <button onClick={() => toggleLogs(job.id)} style={{ padding:'7px 12px', borderRadius:8, fontSize:12, background:C.bg3, color:C.accent2, border:`1px solid ${C.border}`, cursor:'pointer' }}>
                            {showLogs[k] ? 'Hide Logs' : 'View Evidence'}
                          </button>
                          {status==='OPEN' && (
                            <button onClick={() => handleCancel(job.id)} disabled={loading} style={Btn('#ef4444',true)}>Cancel</button>
                          )}
                          {status==='ACCEPTED' && (
                            <div style={{ display:'flex', gap:8, flex:1 }}>
                              <input style={{ ...Inp(C), flex:1 }} placeholder="Paste supervisor wallet address (0x…)"
                                value={supAddr[k]||''} onChange={e => setSupAddr(p => ({ ...p, [k]:e.target.value }))} />
                              <button onClick={() => handleAssign(job.id)} disabled={loading} style={Btn(C.accent,true)}>Assign Supervisor</button>
                            </div>
                          )}
                          {status==='COMPLETED' && !job.clientApproved && (
                            <button onClick={() => handleApprove(job.id)} disabled={loading} style={Btn('#10b981')}>Approve Work</button>
                          )}
                          {['IN_PROGRESS','COMPLETED'].includes(status) && (
                            <button onClick={() => raiseDispute(job.id)} disabled={loading} style={Btn('#ef4444',true)}>Raise Dispute</button>
                          )}
                        </div>

                        {showLogs[k] && (
                          <div style={{ background:'rgba(0,0,0,0.2)', borderRadius:10, padding:14 }}>
                            {logs.length===0
                              ? <p style={{ fontSize:13, color:'rgba(255,255,255,0.3)' }}>No progress logs yet.</p>
                              : logs.map((log,i) => {
                                  const files = parseIPFSFromLog(log);
                                  return (
                                    <div key={i} style={{ marginBottom:8, padding:'8px 12px', background:C.bg3, borderRadius:8, borderLeft:`2px solid ${C.accent}` }}>
                                      {files.length > 0
                                        ? files.map((f,j) => (
                                            <div key={j} style={{ display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:2 }}>
                                              <span style={{ color:C.text }}>📄 {f.name}</span>
                                              <a href={f.url} target="_blank" rel="noreferrer" style={{ color:C.accent }}>View on IPFS ↗</a>
                                            </div>
                                          ))
                                        : <span style={{ fontSize:12, color:C.muted }}>{log}</span>
                                      }
                                    </div>
                                  );
                                })
                            }
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* POST JOB */}
          {view==='post' && (
            <div>
              <div style={{ marginBottom:24 }}>
                <h2 style={{ color:'#fff', fontSize:22, marginBottom:4 }}>Post a Job</h2>
                <p style={{ color:'rgba(255,255,255,0.4)', fontSize:14 }}>Payment is locked in smart contract escrow until work is approved</p>
              </div>
              <div style={{ background:C.bg3, border:`1px solid ${C.border}`, borderRadius:16, padding:28, maxWidth:600 }}>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:16 }}>
                  <div>
                    <label style={{ fontSize:12, color:C.muted, marginBottom:6, display:'block' }}>Job Title</label>
                    <input style={Inp(C)} placeholder="e.g. Logo Design, Video Editing…" value={form.title} onChange={e => setForm(f => ({ ...f, title:e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ fontSize:12, color:C.muted, marginBottom:6, display:'block' }}>Required Skill</label>
                    <input style={Inp(C)} placeholder="e.g. Graphic Design, Writing…" value={form.skill} onChange={e => setForm(f => ({ ...f, skill:e.target.value }))} />
                  </div>
                </div>
                <div style={{ marginBottom:16 }}>
                  <label style={{ fontSize:12, color:C.muted, marginBottom:6, display:'block' }}>Job Description</label>
                  <textarea style={{ ...Inp(C), minHeight:100, resize:'vertical' }}
                    placeholder="Describe the work, deliverables, and any requirements…"
                    value={form.description} onChange={e => setForm(f => ({ ...f, description:e.target.value }))} />
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:24 }}>
                  <div>
                    <label style={{ fontSize:12, color:C.muted, marginBottom:6, display:'block' }}>Skill Level Required</label>
                    <select style={Inp(C)} value={form.level} onChange={e => setForm(f => ({ ...f, level:e.target.value }))}>
                      <option value="0">Beginner</option>
                      <option value="1">Intermediate</option>
                      <option value="2">Expert</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize:12, color:C.muted, marginBottom:6, display:'block' }}>Payment (ETH)</label>
                    <input style={Inp(C)} placeholder="e.g. 0.5" value={form.payment} onChange={e => setForm(f => ({ ...f, payment:e.target.value }))} />
                  </div>
                </div>
                {form.payment && (
                  <div style={{ background:'rgba(59,130,246,0.1)', border:`1px solid ${C.border}`, borderRadius:10, padding:'12px 16px', marginBottom:20, fontSize:13 }}>
                    <div style={{ color:C.accent2, fontWeight:700, marginBottom:4 }}>Payment breakdown</div>
                    <div style={{ color:C.muted }}>Worker receives: <strong style={{ color:'#fff' }}>{(parseFloat(form.payment||0)*0.98).toFixed(4)} ETH</strong></div>
                    <div style={{ color:C.muted }}>Platform fee (2%): <strong style={{ color:'#fff' }}>{(parseFloat(form.payment||0)*0.02).toFixed(4)} ETH</strong></div>
                  </div>
                )}
                <button onClick={handlePost} disabled={loading || !wallet.account} style={{ ...Btn(C.accent), width:'100%', padding:13, fontSize:15, opacity: !wallet.account ? 0.5 : 1 }}>
                  {loading ? 'Locking ETH in escrow…' : !wallet.account ? 'Connect Wallet First' : 'Post Job & Lock ETH'}
                </button>
              </div>
            </div>
          )}

          {/* SPENDING */}
          {view==='spend' && (
            <div>
              <div style={{ marginBottom:24 }}>
                <h2 style={{ color:'#fff', fontSize:22, marginBottom:4 }}>Spending Overview</h2>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
                {[
                  { v:myJobs.reduce((a,j)=>a+parseFloat(formatEth(j.payment)||0),0).toFixed(3)+' ETH', l:'Total Escrowed'  },
                  { v:byStatus('PAID').reduce((a,j)=>a+parseFloat(formatEth(j.payment)||0),0).toFixed(3)+' ETH', l:'Total Paid Out' },
                  { v:myJobs.length, l:'Jobs Posted' },
                ].map(s => (
                  <div key={s.l} style={{ background:C.bg3, border:`1px solid ${C.border}`, borderRadius:10, padding:'14px 16px' }}>
                    <div style={{ fontSize:11, fontWeight:700, color:'rgba(255,255,255,0.3)', marginBottom:6, textTransform:'uppercase', letterSpacing:'.06em' }}>{s.l}</div>
                    <div style={{ fontSize:18, fontWeight:800, color:C.accent }}>{s.v}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

const Alert  = ({ msg, onClose, accent }) => { const c = msg.t==='error'?'#ef4444':msg.t==='ok'?'#10b981':accent; return <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'12px 16px', borderRadius:10, background:c+'18', border:`1px solid ${c}44`, marginBottom:16, fontSize:14, color:c }}>{msg.m}<button onClick={onClose} style={{ background:'none', border:'none', color:c, cursor:'pointer', fontSize:16 }}>×</button></div>; };
const Banner = ({ text, btnText, onBtn, color }) => <div style={{ background:color+'18', border:`1px solid ${color}44`, borderRadius:12, padding:'14px 20px', marginBottom:20, display:'flex', justifyContent:'space-between', alignItems:'center' }}><span style={{ color, fontSize:14 }}>{text}</span><button onClick={onBtn} style={{ padding:'7px 14px', borderRadius:8, background:color, color:'#fff', border:'none', fontWeight:700, cursor:'pointer', fontSize:13 }}>{btnText}</button></div>;
const Empty  = ({ icon, title, sub, children }) => <div style={{ textAlign:'center', padding:'48px 24px', background:'rgba(255,255,255,0.02)', borderRadius:14, border:'1px solid rgba(255,255,255,0.06)' }}><div style={{ fontSize:48, marginBottom:14 }}>{icon}</div><h3 style={{ color:'#fff', marginBottom:8 }}>{title}</h3><p style={{ color:'rgba(255,255,255,0.4)', marginBottom:children?20:0 }}>{sub}</p>{children}</div>;
const Btn    = (color, small) => ({ padding:small?'8px 14px':'10px 18px', borderRadius:8, fontSize:small?13:14, fontWeight:700, background:color, color:'#fff', border:'none', cursor:'pointer' });
const Inp    = (C) => ({ width:'100%', padding:'10px 12px', borderRadius:8, fontSize:14, background:'rgba(255,255,255,0.05)', border:`1px solid ${C.border}`, color:'#fff', outline:'none', boxSizing:'border-box' });