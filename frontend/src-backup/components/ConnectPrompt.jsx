import './ConnectPrompt.css';

export default function ConnectPrompt({ wallet }) {
  return (
    <div className="connect-screen">
      <div className="connect-card">
        <div className="connect-icon">⛓</div>
        <h1>ChainWork</h1>
        <p className="connect-tagline">
          A trustless job marketplace powered by Ethereum smart contracts.
          Escrow-protected payments. Multi-signature approvals. Zero intermediaries.
        </p>
        <div className="features-grid">
          {[
            { icon: '🔒', label: 'Escrow Protected',    desc: 'Funds locked until work approved' },
            { icon: '✍️', label: 'Multi-Sig Approval',  desc: 'Client + Supervisor must approve' },
            { icon: '🔍', label: 'Supervisor Verified', desc: 'Neutral third-party oversight' },
            { icon: '📋', label: 'Immutable Audit Trail', desc: 'Every action on the blockchain' },
          ].map(f => (
            <div key={f.label} className="feature-tile">
              <span className="feature-icon">{f.icon}</span>
              <strong>{f.label}</strong>
              <span>{f.desc}</span>
            </div>
          ))}
        </div>
        {wallet.error && <div className="msg-error">{wallet.error}</div>}
        <button className="connect-btn" onClick={wallet.connect} disabled={wallet.connecting}>
          {wallet.connecting ? 'Connecting to MetaMask…' : '🦊 Connect MetaMask Wallet'}
        </button>
        {!wallet.isMetaMask && (
          <p className="install-note">
            MetaMask not detected.{' '}
            <a href="https://metamask.io" target="_blank" rel="noreferrer">Install MetaMask →</a>
          </p>
        )}
      </div>
    </div>
  );
}