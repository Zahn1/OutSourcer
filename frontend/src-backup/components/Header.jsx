import './Header.css';

export default function Header({ wallet }) {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="logo">
          <span className="logo-icon">⛓</span>
          <div>
            <span className="logo-name">ChainWork</span>
            <span className="logo-sub">Decentralised Job Marketplace</span>
          </div>
        </div>
        <div className="header-right">
          {wallet.account ? (
            <div className="wallet-info">
              <div className="wallet-network">
                <span className={`dot ${wallet.isCorrectNetwork ? 'dot-green' : 'dot-red'}`} />
                {wallet.isCorrectNetwork ? 'Hardhat Local' : 'Wrong Network'}
              </div>
              <div className="wallet-address">
                <span className="address">{wallet.shortAccount}</span>
                <span className="wallet-balance">{wallet.balance} ETH</span>
              </div>
            </div>
          ) : (
            <button className="btn-primary" onClick={wallet.connect} disabled={wallet.connecting}>
              {wallet.connecting ? 'Connecting…' : '🦊 Connect MetaMask'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}