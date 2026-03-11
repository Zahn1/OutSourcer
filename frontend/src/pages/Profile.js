import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '../hooks/useWallet';
import { JOB_STATUS } from '../constants/config';

function Profile() {
  const { account, isConnected } = useWallet();
  const [stats, setStats] = useState({
    totalJobs: 0,
    completedJobs: 0,
    pendingJobs: 0,
    totalEarned: '0',
    totalSpent: '0'
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (account) {
      calculateStats();
    }
  }, [account]);

  const calculateStats = async () => {
    // This would typically fetch from the blockchain
    // For now, we'll show placeholder stats
    setLoading(true);
    
    // Simulate loading
    setTimeout(() => {
      setStats({
        totalJobs: 5,
        completedJobs: 3,
        pendingJobs: 2,
        totalEarned: '2.5',
        totalSpent: '1.2'
      });
      setLoading(false);
    }, 1000);
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };

  if (!isConnected) {
    return (
      <div className="page-container">
        <h1>Profile</h1>
        <p>Please connect your wallet to view your profile.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <h1>Profile</h1>
      
      <div className="profile-header">
        <div className="profile-info">
          <h2>Wallet Address</h2>
          <p className="wallet-address-large">{account}</p>
          <p className="wallet-address-short">{formatAddress(account)}</p>
        </div>
      </div>
      
      <div className="profile-stats">
        <div className="stat-card">
          <div className="stat-value">{stats.totalJobs}</div>
          <div className="stat-label">Total Jobs</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.completedJobs}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.pendingJobs}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.totalEarned} ETH</div>
          <div className="stat-label">Total Earned</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.totalSpent} ETH</div>
          <div className="stat-label">Total Spent</div>
        </div>
      </div>
      
      <div className="profile-actions" style={{ marginTop: '2rem', textAlign: 'center' }}>
        <Link to="/dashboard" className="btn btn-primary" style={{ marginRight: '1rem' }}>
          View Dashboard
        </Link>
        <Link to="/browse" className="btn">
          Browse Jobs
        </Link>
      </div>
    </div>
  );
}

export default Profile;