import TalentCard from './TalentCard';

const CATEGORIES = [
  { id:'web3',    name:'Web3 & Blockchain', icon:'⛓',  count:54  },
  { id:'dev',     name:'Development',       icon:'💻', count:142 },
  { id:'design',  name:'Design & Creative', icon:'🎨', count:89  },
  { id:'data',    name:'Data Science & AI', icon:'🤖', count:67  },
  { id:'mobile',  name:'Mobile Apps',       icon:'📱', count:48  },
  { id:'devops',  name:'DevOps & Cloud',    icon:'☁️', count:41  },
  { id:'writing', name:'Writing & Content', icon:'✍️', count:36  },
  { id:'video',   name:'Video & Animation', icon:'🎬', count:29  },
];

const SAMPLE_TALENT = [
  { address:'0x3C44', name:'Alice Banda',  skill:'Smart Contract Developer', level:2, education:'MSc Computer Science',    completedJobs:24, reputation:92, available:true  },
  { address:'0x9047', name:'Bob Mwale',    skill:'Full Stack Developer',     level:2, education:'BSc Software Engineering', completedJobs:18, reputation:88, available:false },
  { address:'0x1563', name:'Clara Phiri',  skill:'UI/UX Designer',           level:1, education:'BA Graphic Design',       completedJobs:31, reputation:95, available:true  },
];

export default function HomePage({ wallet, setPage }) {
  return (
    <div>
      {/* HERO */}
      <div className="hero">
        <div className="hero-inner">
          <div className="fade-up">
            <div className="hero-eyebrow">
              <span className="pulse" style={{ width:7, height:7, borderRadius:'50%', background:'var(--green)', display:'inline-block' }} />
              Live on Ethereum · Escrow Protected · Trustless
            </div>
            <h1>
              Hire blockchain talent<br />
              <span className="grad">your project needs</span>
            </h1>
            <p className="hero-sub">
              ChainWork is a decentralised freelance marketplace where payments are protected by smart contracts. No middlemen. No disputes. Just work.
            </p>
            <div className="hero-ctas">
              <button className="btn btn-brand btn-lg" onClick={() => setPage('hire')}>Find Talent →</button>
              <button className="btn btn-outline btn-lg" onClick={() => setPage('find-work')}>Find Work</button>
            </div>
            <div className="hero-search-bar">
              <input placeholder="Search for a skill or job..." />
              <button className="btn btn-brand">Search</button>
            </div>
            <div className="hero-tags">
              {['Solidity','React','Python','UI/UX','Node.js','Rust','Web3'].map(t => (
                <span key={t} className="hero-tag">{t}</span>
              ))}
            </div>
          </div>

          <div className="hero-stats fade-up" style={{ animationDelay:'.15s' }}>
            {[
              { icon:'💼', num:'2,400+', lbl:'Jobs Posted' },
              { icon:'👷', num:'890+',   lbl:'Active Freelancers' },
              { icon:'⛓', num:'$1.2M',  lbl:'Paid On-Chain' },
              { icon:'⭐', num:'98%',    lbl:'Satisfaction Rate' },
            ].map(s => (
              <div key={s.lbl} className="stat-card">
                <div className="stat-icon">{s.icon}</div>
                <div className="stat-num">{s.num}</div>
                <div className="stat-lbl">{s.lbl}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CATEGORIES */}
      <div className="sec">
        <div className="sec-inner">
          <div className="sec-hd">
            <div className="sec-eye">Browse by Category</div>
            <h2>Find talent in every skill area</h2>
            <p>From Web3 development to creative design — find verified freelancers in every field</p>
          </div>
          <div className="cats">
            {CATEGORIES.map(c => (
              <div key={c.id} className="cat-card" onClick={() => setPage('find-work')}>
                <div className="cat-icon">{c.icon}</div>
                <div className="cat-name">{c.name}</div>
                <div className="cat-cnt">{c.count} jobs</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* HOW IT WORKS */}
      <div className="sec" style={{ background:'var(--bg1)', borderTop:'1px solid var(--b0)', borderBottom:'1px solid var(--b0)' }}>
        <div className="sec-inner">
          <div className="sec-hd">
            <div className="sec-eye">How It Works</div>
            <h2>Get paid securely, every time</h2>
            <p>Smart contracts handle escrow automatically — no trust required</p>
          </div>
          <div className="hiw">
            {[
              { n:'01', icon:'📋', title:'Client Posts a Job',       desc:'Describe the work, set a budget, and deposit ETH into the smart contract escrow. Funds are locked — you only pay if satisfied.' },
              { n:'02', icon:'🔧', title:'Worker Accepts & Delivers', desc:'Registered freelancers browse open jobs, accept work that matches their skills, and log progress updates on-chain for full transparency.' },
              { n:'03', icon:'✅', title:'Multi-Sig Fund Release',    desc:'Both the client and assigned supervisor must approve the work before ETH is automatically released to the freelancer. No manual transfers.' },
            ].map(s => (
              <div key={s.n} className="hiw-card">
                <div className="hiw-n">{s.n}</div>
                <span className="hiw-icon">{s.icon}</span>
                <div className="hiw-title">{s.title}</div>
                <div className="hiw-desc">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FEATURED TALENT */}
      <div className="sec">
        <div className="sec-inner">
          <div className="sec-hd" style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-end' }}>
            <div>
              <div className="sec-eye">Top Talent</div>
              <h2>Verified on-chain freelancers</h2>
            </div>
            <button className="btn btn-outline" onClick={() => setPage('hire')}>View All →</button>
          </div>
          <div className="talent-grid">
            {SAMPLE_TALENT.map(t => <TalentCard key={t.address} talent={t} />)}
          </div>
        </div>
      </div>

      {/* CTA BANNER */}
      <div className="sec" style={{ paddingTop:0 }}>
        <div className="sec-inner">
          <div style={{
            background:'linear-gradient(135deg,rgba(14,165,233,.13) 0%,rgba(20,184,166,.08) 100%)',
            border:'1px solid rgba(14,165,233,.18)', borderRadius:'var(--rxl)',
            padding:'52px 44px', textAlign:'center',
          }}>
            <h2 style={{ fontSize:'clamp(26px,3vw,40px)', marginBottom:14 }}>Ready to get started?</h2>
            <p style={{ color:'var(--t1)', fontSize:16, marginBottom:30, maxWidth:440, margin:'0 auto 30px' }}>
              Join thousands of clients and freelancers building the future of work on-chain.
            </p>
            <div style={{ display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap' }}>
              <button className="btn btn-brand btn-lg" onClick={() => setPage('client')}>Post a Job</button>
              <button className="btn btn-outline btn-lg" onClick={() => setPage('worker')}>Start Earning</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
