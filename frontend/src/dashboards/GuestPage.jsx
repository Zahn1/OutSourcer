import { useState } from 'react';

export default function GuestPage({ onSignUp }) {
  const [search, setSearch] = useState('');

  const stats = [
    { val:'2,400+', lbl:'Jobs Posted'        },
    { val:'890+',   lbl:'Active Freelancers' },
    { val:'$2.1M',  lbl:'ETH Paid Out'       },
    { val:'99.2%',  lbl:'Dispute Resolution' },
  ];

  return (
    <div style={{ minHeight:'100vh', background:'#0e0e14', color:'#e2e8f0' }}>

      {/* Navbar */}
      <nav style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 32px', height:64, background:'rgba(14,14,20,0.95)', borderBottom:'1px solid rgba(255,255,255,0.06)', position:'sticky', top:0, zIndex:100, backdropFilter:'blur(12px)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:32, height:32, borderRadius:8, background:'linear-gradient(135deg, #6366f1, #8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16 }}>⛓</div>
          <span style={{ fontWeight:800, fontSize:18, color:'#fff' }}>OutSourcer</span>
          <span style={{ fontSize:10, padding:'2px 8px', borderRadius:20, background:'rgba(99,102,241,0.15)', color:'#818cf8', border:'1px solid rgba(99,102,241,0.3)', marginLeft:4 }}>BETA</span>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={onSignUp} style={{ padding:'8px 18px', borderRadius:8, fontSize:14, fontWeight:600, background:'transparent', color:'rgba(255,255,255,0.6)', border:'1px solid rgba(255,255,255,0.15)', cursor:'pointer' }}>Log in</button>
          <button onClick={onSignUp} style={{ padding:'8px 18px', borderRadius:8, fontSize:14, fontWeight:700, background:'#6366f1', color:'#fff', border:'none', cursor:'pointer' }}>Get Started →</button>
        </div>
      </nav>

      {/* Hero */}
      <div style={{ textAlign:'center', padding:'80px 24px 60px', borderBottom:'1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display:'inline-block', fontSize:12, fontWeight:700, letterSpacing:'.1em', padding:'6px 16px', borderRadius:20, marginBottom:24, background:'rgba(99,102,241,0.1)', color:'#818cf8', border:'1px solid rgba(99,102,241,0.2)' }}>
          ● ESCROW PROTECTED · TRUSTLESS · DECENTRALIZED
        </div>
        <h1 style={{ fontSize:'clamp(36px,6vw,64px)', fontWeight:900, lineHeight:1.1, marginBottom:20, color:'#fff' }}>
          Find talent for<br /><span style={{ color:'#6366f1' }}>any job, any skill</span>
        </h1>
        <p style={{ fontSize:18, color:'rgba(255,255,255,0.5)', maxWidth:520, margin:'0 auto 36px', lineHeight:1.7 }}>
          The decentralized freelance marketplace. Post any job, find any talent — with smart contract escrow protecting every payment.
        </p>
        <div style={{ display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap' }}>
          <button onClick={onSignUp} style={{ padding:'14px 32px', borderRadius:10, fontSize:16, fontWeight:700, background:'#6366f1', color:'#fff', border:'none', cursor:'pointer' }}>Start as Freelancer</button>
          <button onClick={onSignUp} style={{ padding:'14px 32px', borderRadius:10, fontSize:16, fontWeight:600, background:'rgba(255,255,255,0.06)', color:'#fff', border:'1px solid rgba(255,255,255,0.15)', cursor:'pointer' }}>Post a Job</button>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', borderBottom:'1px solid rgba(255,255,255,0.06)' }}>
        {stats.map(s => (
          <div key={s.lbl} style={{ padding:'28px 24px', textAlign:'center', borderRight:'1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontSize:28, fontWeight:900, color:'#6366f1', marginBottom:6 }}>{s.val}</div>
            <div style={{ fontSize:13, color:'rgba(255,255,255,0.4)' }}>{s.lbl}</div>
          </div>
        ))}
      </div>

      {/* No dummy jobs — sign up to see real ones */}
      <div style={{ maxWidth:700, margin:'0 auto', padding:'64px 24px', textAlign:'center' }}>
        <div style={{ fontSize:48, marginBottom:20 }}>💼</div>
        <h2 style={{ color:'#fff', fontSize:28, marginBottom:12 }}>Jobs posted by real clients</h2>
        <p style={{ color:'rgba(255,255,255,0.4)', fontSize:16, marginBottom:36, lineHeight:1.7 }}>
          Sign up to browse all live job listings across any industry — design, development, writing, marketing, consulting and more. Every payment is protected by smart contract escrow.
        </p>
        <button onClick={onSignUp} style={{ padding:'14px 36px', borderRadius:10, fontSize:16, fontWeight:700, background:'#6366f1', color:'#fff', border:'none', cursor:'pointer', marginBottom:16 }}>
          Sign Up to Browse Jobs →
        </button>
        <div style={{ display:'flex', gap:24, justifyContent:'center', flexWrap:'wrap', marginTop:32 }}>
          {['Design & Creative','Writing & Content','Development','Marketing','Consulting','Data & Analytics','Video & Audio','Admin Support'].map(cat => (
            <div key={cat} style={{ fontSize:13, color:'rgba(255,255,255,0.3)', padding:'6px 14px', borderRadius:20, border:'1px solid rgba(255,255,255,0.08)' }}>{cat}</div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div style={{ maxWidth:700, margin:'0 auto 64px', padding:'36px 32px', borderRadius:20, textAlign:'center', background:'linear-gradient(135deg,rgba(99,102,241,0.15),rgba(139,92,246,0.1))', border:'1px solid rgba(99,102,241,0.2)', marginLeft:24, marginRight:24 }}>
        <h3 style={{ color:'#fff', fontSize:22, marginBottom:10 }}>Ready to get started?</h3>
        <p style={{ color:'rgba(255,255,255,0.5)', marginBottom:24 }}>Create an account in 60 seconds. Just a Google account and a crypto wallet.</p>
        <button onClick={onSignUp} style={{ padding:'14px 36px', borderRadius:10, fontSize:16, fontWeight:700, background:'#6366f1', color:'#fff', border:'none', cursor:'pointer' }}>Create Free Account →</button>
      </div>
    </div>
  );
}