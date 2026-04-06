import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import AccountPicker from '../components/AccountPicker';
import { useWallet } from '../hooks/useWallet';

export default function OnboardingFlow({ onComplete }) {
  const { loginWithGoogle, saveRole } = useAuth();
  const wallet = useWallet();

  const [step,      setStep]     = useState('google');
  const [authErr,   setAuthErr]  = useState(null);
  const [loggingIn, setLoggingIn]= useState(false);

  const handleGoogle = async () => {
    setLoggingIn(true); setAuthErr(null);
    try { await loginWithGoogle(); setStep('role'); }
    catch { setAuthErr('Google sign-in failed. Please try again.'); }
    finally { setLoggingIn(false); }
  };

  const handleRole = (r) => { saveRole(r); setStep('wallet'); };

  const handleWalletConnect = async () => {
    if (!window.ethereum) { window.open('https://metamask.io/download/', '_blank'); return; }
    await wallet.connect();
  };

  const handleAccountSelected = (addr) => { wallet.selectAccount(addr); onComplete(); };

  const roles = [
    {
      id: 'worker', icon: '🔧', title: 'Freelancer / Worker',
      desc: 'Browse jobs, accept work, upload evidence, get paid in ETH',
      color: '#0d9488', bg: 'rgba(13,148,136,0.08)', border: 'rgba(13,148,136,0.3)',
      levels: ['Entry-level', 'Intermediate', 'Expert'],
    },
    {
      id: 'client', icon: '💼', title: 'Job Offerer / Client',
      desc: 'Post jobs, assign AI supervisor, approve completed work',
      color: '#3b82f6', bg: 'rgba(59,130,246,0.08)', border: 'rgba(59,130,246,0.3)',
      levels: ['Individual', 'Startup', 'Enterprise'],
    },
    {
      id: 'supervisor', icon: '🤖', title: 'BlockSupervisor Panel',
      desc: 'AI system panel — manage job analysis and submission reviews',
      color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.3)',
      levels: ['AI Engine', 'System Tool'],
    },
  ];

  const steps = ['google', 'role', 'wallet'];
  const si    = steps.indexOf(step);

  return (
    <>
      {wallet.picking && (
        <AccountPicker accounts={wallet.allAccounts} provider={wallet.provider} onSelect={handleAccountSelected} />
      )}
      <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#0a0a0f', padding:24 }}>
        <div style={{ width:'100%', maxWidth:500 }}>

          {/* Progress bar */}
          <div style={{ display:'flex', justifyContent:'center', gap:8, marginBottom:40 }}>
            {steps.map((s, i) => (
              <div key={s} style={{ width:si>=i?28:8, height:8, borderRadius:4, transition:'all .3s', background:si>=i?'#6366f1':'rgba(255,255,255,0.1)' }} />
            ))}
          </div>

          {/* Google sign in */}
          {step==='google' && (
            <div style={{ textAlign:'center' }}>
              <div style={{ fontSize:48, marginBottom:16 }}>⛓</div>
              <h2 style={{ color:'#fff', fontSize:24, marginBottom:8 }}>Welcome to OutSourcer</h2>
              <p style={{ color:'rgba(255,255,255,0.5)', marginBottom:8, fontSize:14 }}>
                Decentralized job marketplace powered by Ethereum
              </p>
              <p style={{ color:'rgba(255,255,255,0.3)', fontSize:13, marginBottom:32 }}>
                Sign in with Google to create your account
              </p>
              {authErr && (
                <div style={{ background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.3)', borderRadius:10, padding:12, marginBottom:20, color:'#ef4444', fontSize:14 }}>
                  {authErr}
                </div>
              )}
              <button onClick={handleGoogle} disabled={loggingIn} style={{
                width:'100%', padding:14, borderRadius:10, fontSize:16, fontWeight:600,
                background:'#fff', color:'#1a1a1a', border:'none', cursor:'pointer',
                display:'flex', alignItems:'center', justifyContent:'center', gap:12,
                opacity:loggingIn?0.7:1,
              }}>
                <svg width="20" height="20" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                {loggingIn ? 'Signing in…' : 'Continue with Google'}
              </button>
            </div>
          )}

          {/* Role picker */}
          {step==='role' && (
            <div>
              <div style={{ textAlign:'center', marginBottom:32 }}>
                <h2 style={{ color:'#fff', fontSize:24, marginBottom:8 }}>What brings you here?</h2>
                <p style={{ color:'rgba(255,255,255,0.5)', fontSize:14 }}>Choose your account type</p>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {roles.map(r => (
                  <button key={r.id} onClick={() => handleRole(r.id)} style={{
                    background:r.bg, border:`1px solid ${r.border}`, borderRadius:14,
                    padding:'18px 20px', cursor:'pointer', textAlign:'left',
                    display:'flex', alignItems:'center', gap:16,
                  }}>
                    <div style={{ fontSize:32, flexShrink:0 }}>{r.icon}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ color:r.color, fontWeight:700, fontSize:16, marginBottom:4 }}>{r.title}</div>
                      <div style={{ color:'rgba(255,255,255,0.5)', fontSize:13, marginBottom:8 }}>{r.desc}</div>
                      <div style={{ display:'flex', gap:6 }}>
                        {r.levels.map(l => (
                          <span key={l} style={{ fontSize:11, padding:'2px 8px', borderRadius:20, background:'rgba(255,255,255,0.05)', color:'rgba(255,255,255,0.4)', border:'1px solid rgba(255,255,255,0.1)' }}>{l}</span>
                        ))}
                      </div>
                    </div>
                    <div style={{ color:r.color, fontSize:20 }}>→</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Wallet connect */}
          {step==='wallet' && (
            <div style={{ textAlign:'center' }}>
              <div style={{ fontSize:48, marginBottom:16 }}>🦊</div>
              <h2 style={{ color:'#fff', fontSize:24, marginBottom:8 }}>Connect your wallet</h2>
              <p style={{ color:'rgba(255,255,255,0.5)', marginBottom:8, fontSize:14 }}>
                Each user must connect their own distinct wallet address
              </p>
              <p style={{ color:'rgba(255,255,255,0.3)', fontSize:13, marginBottom:32 }}>
                You will be shown all available accounts — pick yours carefully
              </p>
              {wallet.error && (
                <div style={{ background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.3)', borderRadius:10, padding:12, marginBottom:16, color:'#ef4444', fontSize:13 }}>
                  {wallet.error}
                </div>
              )}
              <button onClick={handleWalletConnect} disabled={wallet.connecting} style={{
                width:'100%', padding:14, borderRadius:10, fontSize:16, fontWeight:700,
                background:'#f6851b', color:'#fff', border:'none', cursor:'pointer', marginBottom:12,
                opacity:wallet.connecting?0.7:1,
              }}>
                {wallet.connecting ? '⏳ Connecting…' : window.ethereum ? '🦊 Connect MetaMask' : '📥 Install MetaMask'}
              </button>
              {!window.ethereum && (
                <p style={{ color:'rgba(255,255,255,0.3)', fontSize:13, marginBottom:16 }}>
                  MetaMask is the recommended wallet for this platform
                </p>
              )}
              <button onClick={onComplete} style={{
                width:'100%', padding:12, borderRadius:10, fontSize:14,
                background:'transparent', color:'rgba(255,255,255,0.3)',
                border:'1px solid rgba(255,255,255,0.1)', cursor:'pointer',
              }}>
                Skip for now (limited functionality)
              </button>
            </div>
          )}

        </div>
      </div>
    </>
  );
}