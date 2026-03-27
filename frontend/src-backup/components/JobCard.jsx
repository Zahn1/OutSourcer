import { JobStatus, SkillLevelLabel, shortAddr, formatEth } from '../hooks/useContract';
import './JobCard.css';

export default function JobCard({ job, children }) {
  if (!job) return null;
  const statusLabel = JobStatus[Number(job.status)] || 'UNKNOWN';
  const statusClass = statusLabel.toLowerCase().replace('_', '-');

  return (
    <div className="job-card">
      <div className="job-card-top">
        <div className="job-title-row">
          <h3 className="job-title">{job.title}</h3>
          <span className={`badge badge-${statusClass}`}>{statusLabel.replace('_', ' ')}</span>
        </div>
        <p className="job-desc">{job.description}</p>
      </div>
      <div className="job-meta">
        <MetaItem label="Skill"    value={job.requiredSkill} />
        <MetaItem label="Level"    value={SkillLevelLabel[Number(job.requiredLevel)]} />
        <MetaItem label="Payment"  value={`${formatEth(job.payment)} ETH`} accent />
        <MetaItem label="Job #"    value={`#${job.id}`} mono />
        <MetaItem label="Client"   value={shortAddr(job.client)} mono />
        {job.worker && job.worker !== '0x0000000000000000000000000000000000000000' && (
          <MetaItem label="Worker" value={shortAddr(job.worker)} mono />
        )}
      </div>
      <div className="approval-row">
        <ApprovalDot label="Client"     done={job.clientApproved} />
        <span className="sep">+</span>
        <ApprovalDot label="Supervisor" done={job.supervisorApproved} />
        <span className="sep">=</span>
        <span className={`approval-result ${job.clientApproved && job.supervisorApproved ? 'done' : ''}`}>
          {job.clientApproved && job.supervisorApproved ? '✅ Approved' : '⏳ Pending'}
        </span>
      </div>
      {children && <div className="job-actions">{children}</div>}
    </div>
  );
}

function MetaItem({ label, value, accent, mono }) {
  return (
    <div className="meta-item">
      <span className="meta-label">{label}</span>
      <span className={`meta-value ${accent ? 'accent' : ''} ${mono ? 'mono' : ''}`}>{value}</span>
    </div>
  );
}

function ApprovalDot({ label, done }) {
  return (
    <div className={`approval-dot ${done ? 'done' : ''}`}>
      <span>{done ? '✓' : '○'}</span>
      <span>{label}</span>
    </div>
  );
}