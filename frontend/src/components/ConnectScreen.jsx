export default function ConnectScreen({ wallet }) {
  return (
    <div className="connect-screen">
      <div className="connect-box fade-up">
        <div className="connect-logo">⛓</div>
        <h1>ChainWork</h1>
        <p>The trustless freelance marketplace powered by Ethereum smart contracts. No middlemen, no payment disputes — just work.</p>

        <div className="connect-feats">
          {[
            { icon:'🔒', title:'Escrow Protected',      desc:'ETH locked until work is approved' },
            { icon:'✍️', title:'Multi-Sig Approval',    desc:'Client + Supervisor must both sign' },
            { icon:'⛓', title:'On-Chain Reputation',   desc:'Every job stored on the blockchain' },
            { icon:'📋', title:'Immutable Audit Trail', desc:'Full transparency, zero fraud' },
          ].map(f => (
            <div key={f.title} className="connect-feat">
              <div className="connect-feat-icon">{f.icon}</div>
              <strong>{f.title}</strong>
              <span>{f.desc}</span>
            </div>
          ))}
        </div>

        {wallet.error && <div className="alert alert-error">{wallet.error}</div>}

        <button className="btn btn-brand btn-lg btn-full" onClick={wallet.connect} disabled={wallet.connecting}>
          {wallet.connecting
            ? <><span className="spin" />&nbsp;Connecting to MetaMask…</>
            : '🦊 Connect MetaMask to Get Started'}
        </button>

        <p style={{ fontSize:13, color:'var(--t2)', marginTop:14 }}>
          {wallet.isMetaMask
            ? 'MetaMask detected — click above to connect'
            : <>MetaMask not detected. <a href="https://metamask.io" target="_blank" rel="noreferrer" style={{ color:'var(--brand)' }}>Install MetaMask →</a></>}
        </p>
      </div>
    </div>
  );
}
