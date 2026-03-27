export default function Navbar({ wallet, page, setPage }) {
  return (
    <nav className="nav">
      <div className="nav-inner">
        <button className="nav-logo" onClick={() => setPage('home')}>
          <span className="nav-logo-icon">⛓</span>
          ChainWork
        </button>

        <div className="nav-search">
          <span style={{ color:'var(--t2)', fontSize:14 }}>🔍</span>
          <input placeholder="Search jobs, skills, talent..." />
        </div>

        <div className="nav-links">
          {[
            { id:'home',       label:'Home' },
            { id:'find-work',  label:'Find Work' },
            { id:'hire',       label:'Hire Talent' },
          ].map(l => (
            <button key={l.id} className={`nav-link ${page===l.id?'active':''}`} onClick={() => setPage(l.id)}>
              {l.label}
            </button>
          ))}
          {wallet.account && <>
            <button className={`nav-link ${page==='client'?'active':''}`}     onClick={() => setPage('client')}>My Jobs</button>
            <button className={`nav-link ${page==='worker'?'active':''}`}     onClick={() => setPage('worker')}>My Work</button>
            <button className={`nav-link ${page==='supervisor'?'active':''}`} onClick={() => setPage('supervisor')}>Supervisor</button>
          </>}
        </div>

        <div className="nav-right">
          {wallet.account ? (
            <div className="wallet-chip">
              <span className={`net-dot ${wallet.isCorrectNetwork ? 'ok' : 'bad'}`} />
              <span className="wallet-addr">{wallet.shortAccount}</span>
              <span className="wallet-bal">{wallet.balance} ETH</span>
              {!wallet.isCorrectNetwork && (
                <button className="btn btn-sm btn-danger" onClick={wallet.switchNetwork} style={{ padding:'4px 10px', fontSize:11 }}>
                  Switch
                </button>
              )}
            </div>
          ) : (
            <button className="btn btn-brand" onClick={wallet.connect} disabled={wallet.connecting}>
              {wallet.connecting ? <><span className="spin" />&nbsp;Connecting…</> : '🦊 Connect Wallet'}
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
