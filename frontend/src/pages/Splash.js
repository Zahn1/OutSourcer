import React from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '../hooks/useWallet';

function Splash() {
  const { isConnected } = useWallet();

  return (
    <div className="splash">
      <h1>Welcome to WorkRate</h1>
      <p>
        A decentralized freelance marketplace where payments are guaranteed 
        through smart contract escrow. Connect your wallet to start working 
        or hiring talent.
      </p>

      <div className="features">
        <div className="feature">
          <h3>🔒 Secure Escrow</h3>
          <p>Funds are held in smart contract escrow until work is approved</p>
        </div>
        <div className="feature">
          <h3>⚡ Fast Payments</h3>
          <p>Instant payment release upon work approval</p>
        </div>
        <div className="feature">
          <h3>🌍 Global Talent</h3>
          <p>Connect with freelancers and clients worldwide</p>
        </div>
        <div className="feature">
          <h3>🛡️ Dispute Resolution</h3>
          <p>Automatic withdrawal after deadline if client doesn't respond</p>
        </div>
      </div>

      <div className="splash-actions">
        <Link to="/browse" className="btn btn-primary">
          Browse Jobs
        </Link>
        {!isConnected && (
          <p style={{ marginTop: '1rem', color: '#666' }}>
            Connect your wallet to create jobs and submit work
          </p>
        )}
      </div>
    </div>
  );
}

export default Splash;