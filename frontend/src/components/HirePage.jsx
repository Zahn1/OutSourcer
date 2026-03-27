import { useState } from 'react';
import TalentCard from './TalentCard';

const TALENT = [
  { address:'0x3C44', name:'Alice Banda',   skill:'Smart Contract Developer', level:2, education:'MSc Computer Science',      completedJobs:24, reputation:92, available:true  },
  { address:'0x9047', name:'Bob Mwale',     skill:'Full Stack Developer',     level:2, education:'BSc Software Engineering',  completedJobs:18, reputation:88, available:false },
  { address:'0x1563', name:'Clara Phiri',   skill:'UI/UX Designer',           level:1, education:'BA Graphic Design',        completedJobs:31, reputation:95, available:true  },
  { address:'0x2e98', name:'David Tembo',   skill:'Data Scientist',           level:2, education:'MSc Data Science',         completedJobs:12, reputation:84, available:true  },
  { address:'0x8a12', name:'Eve Zulu',      skill:'Mobile Developer',         level:1, education:'BSc Computer Science',     completedJobs:9,  reputation:79, available:true  },
  { address:'0xcc3d', name:'Frank Chanda',  skill:'DevOps Engineer',          level:2, education:'BSc Information Technology',completedJobs:15, reputation:87, available:false },
];

export default function HirePage({ wallet }) {
  const [search, setSearch] = useState('');
  const [level,  setLevel]  = useState('all');
  const [avail,  setAvail]  = useState('all');

  const filtered = TALENT.filter(t => {
    const matchSearch = t.name.toLowerCase().includes(search.toLowerCase()) || t.skill.toLowerCase().includes(search.toLowerCase());
    const matchLevel  = level === 'all' || Number(t.level) === Number(level);
    const matchAvail  = avail === 'all' || (avail === 'available' ? t.available : !t.available);
    return matchSearch && matchLevel && matchAvail;
  });

  return (
    <div style={{ maxWidth:1320, margin:'0 auto', padding:'32px 24px' }}>
      <div className="dash-hd" style={{ marginBottom:24 }}>
        <h2>Find Talent</h2>
        <p>{TALENT.length} verified on-chain freelancers ready to work</p>
      </div>

      <div style={{ display:'flex', gap:12, marginBottom:28 }}>
        <div style={{ flex:1, display:'flex', background:'var(--bg2)', border:'1px solid var(--b1)', borderRadius:'var(--r)', padding:'0 14px', gap:9, alignItems:'center' }}>
          <span style={{ color:'var(--t2)' }}>🔍</span>
          <input className="inp" style={{ background:'transparent', border:'none', boxShadow:'none', padding:'11px 0' }}
            placeholder="Search by name or skill..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="sel" style={{ width:180 }} value={level} onChange={e => setLevel(e.target.value)}>
          <option value="all">Any Level</option>
          <option value="0">Beginner</option>
          <option value="1">Intermediate</option>
          <option value="2">Expert</option>
        </select>
        <select className="sel" style={{ width:180 }} value={avail} onChange={e => setAvail(e.target.value)}>
          <option value="all">All Freelancers</option>
          <option value="available">Available Now</option>
          <option value="busy">On a Job</option>
        </select>
      </div>

      <div style={{ fontSize:13, color:'var(--t1)', marginBottom:20 }}>{filtered.length} freelancers found</div>

      <div className="talent-grid">
        {filtered.map(t => <TalentCard key={t.address} talent={t} />)}
        {filtered.length === 0 && (
          <div style={{ gridColumn:'1/-1', textAlign:'center', padding:'48px 24px', color:'var(--t1)' }}>
            <div style={{ fontSize:48, marginBottom:14 }}>🔍</div>
            <p>No freelancers match your search. Try different keywords.</p>
          </div>
        )}
      </div>
    </div>
  );
}
