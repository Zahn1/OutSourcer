const LEVELS = ['Beginner', 'Intermediate', 'Expert'];

export default function TalentCard({ talent }) {
  const initials = talent.name.split(' ').map(n => n[0]).join('');
  return (
    <div className="talent-card">
      <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:14 }}>
        <div className="t-avatar">{initials}</div>
        <div style={{ flex:1 }}>
          <div className="t-name">{talent.name}</div>
          <div className="t-skill">{talent.skill}</div>
        </div>
        <span style={{
          fontSize:11, fontWeight:700, padding:'3px 10px', borderRadius:'var(--rf)',
          background: talent.available ? 'var(--green-dim)' : 'var(--bg3)',
          color: talent.available ? 'var(--green)' : 'var(--t2)',
          border: `1px solid ${talent.available ? 'rgba(16,185,129,.2)' : 'var(--b1)'}`,
        }}>
          {talent.available ? 'Available' : 'On Job'}
        </span>
      </div>

      <div className="t-edu">{talent.education}</div>

      <div className="t-stats">
        <div>
          <div className="t-stat-val">{talent.completedJobs}</div>
          <div className="t-stat-key">Jobs Done</div>
        </div>
        <div>
          <div className="t-stat-val">{Number(talent.reputation)}</div>
          <div className="t-stat-key">Reputation</div>
        </div>
        <div>
          <div className="t-stat-val">{LEVELS[Number(talent.level)] || talent.level}</div>
          <div className="t-stat-key">Level</div>
        </div>
      </div>

      <div className="rep-bar">
        <div className="rep-fill" style={{ width:`${Math.min(Number(talent.reputation), 100)}%` }} />
      </div>

      <div style={{ display:'flex', gap:8, marginTop:16 }}>
        <button className="btn btn-outline btn-sm btn-full">View Profile</button>
        {talent.available && <button className="btn btn-brand btn-sm btn-full">Hire</button>}
      </div>
    </div>
  );
}
