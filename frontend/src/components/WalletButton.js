import React from 'react';
import { useWallet } from '../hooks/useWallet';

function WalletButton() {
  const { account, loading, error, connectWallet, disconnectWallet, isConnected } = useWallet();

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  if (loading) {
    return (
      <button className="wallet-button" disabled>
        Connecting...
      </button>
    );
  }

  if (error) {
    return (
      <button className="wallet-button" onClick={connectWallet} title={error}>
        Try Again
      </button>
    );
  }

  if (isConnected) {
    return (
      <button 
        className="wallet-button connected" 
        onClick={disconnectWallet}
        title={account}
      >
        <span className="wallet-address">{formatAddress(account)}</span>
      </button>
    );
  }

  return (
    <button className="wallet-button" onClick={connectWallet}>
      Connect Wallet
    </button>
  );
}

export default WalletButton;