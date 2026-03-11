import React from 'react';
import { Link } from 'react-router-dom';
import WalletButton from './WalletButton';
import { useWallet } from '../hooks/useWallet';

function Navbar() {
  const { isConnected } = useWallet();

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/">WorkRate</Link>
      </div>
      
      <div className="navbar-menu">
        <Link to="/browse">Browse Jobs</Link>
        {isConnected && (
          <>
            <Link to="/create">Create Job</Link>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/profile">Profile</Link>
          </>
        )}
        <WalletButton />
      </div>
    </nav>
  );
}

export default Navbar;