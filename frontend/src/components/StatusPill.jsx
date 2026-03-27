const MAP = {
  OPEN:        'pill-brand',
  ACCEPTED:    'pill-orange',
  IN_PROGRESS: 'pill-purple',
  COMPLETED:   'pill-teal',
  APPROVED:    'pill-gold',
  PAID:        'pill-green',
  DISPUTED:    'pill-red',
};

export default function StatusPill({ status }) {
  const label = (status || 'OPEN').replace('_', ' ');
  return <span className={`pill ${MAP[status] || 'pill-brand'}`}>{label}</span>;
}
