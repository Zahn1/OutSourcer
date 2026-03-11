import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import JobCard from '../components/JobCard';
import { useWallet } from '../hooks/useWallet';

function Dashboard() {
  const { contract, account, isConnected } = useWallet();
  
  const [jobsAsClient, setJobsAsClient] = useState([]);
  const [jobsAsWorker, setJobsAsWorker] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('client');

  useEffect(() => {
    if (contract && account) {
      fetchUserJobs();
    } else {
      setLoading(false);
    }
  }, [contract, account]);

  const fetchUserJobs = async () => {
    try {
      setLoading(true);
      const jobCount = await contract.getJobCount();
      
      if (jobCount > 0) {
        const allJobs = await contract.getJobsByRange(0, jobCount);
        
        // Filter jobs where user is client or worker
        const clientJobs = allJobs.filter(
          job => job.client?.toLowerCase() === account?.toLowerCase()
        );
        
        const workerJobs = allJobs.filter(
          job => job.worker?.toLowerCase() === account?.toLowerCase()
        );
        
        setJobsAsClient(clientJobs);
        setJobsAsWorker(workerJobs);
      }
    } catch (err) {
      console.error('Error fetching user jobs:', err);
      setError('Failed to load your jobs. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="page-container">
        <h1>Dashboard</h1>
        <p>Please connect your wallet to view your dashboard.</p>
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

  if (error) {
    return (
      <div className="page-container">
        <h1>Dashboard</h1>
        <p className="error">{error}</p>
        <button onClick={fetchUserJobs} className="btn btn-primary">
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="page-container">
      <h1>Dashboard</h1>
      
      <div className="dashboard-stats" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
        <div className="stat-card">
          <div className="stat-value">{jobsAsClient.length}</div>
          <div className="stat-label">Jobs as Client</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{jobsAsWorker.length}</div>
          <div className="stat-label">Jobs as Worker</div>
        </div>
      </div>
      
      <div className="dashboard-tabs">
        <button 
          className={`dashboard-tab ${activeTab === 'client' ? 'active' : ''}`}
          onClick={() => setActiveTab('client')}
        >
          As Client ({jobsAsClient.length})
        </button>
        <button 
          className={`dashboard-tab ${activeTab === 'worker' ? 'active' : ''}`}
          onClick={() => setActiveTab('worker')}
        >
          As Worker ({jobsAsWorker.length})
        </button>
      </div>
      
      <div className="dashboard-content">
        {activeTab === 'client' && (
          <div>
            <h2>Jobs You've Created</h2>
            {jobsAsClient.length === 0 ? (
              <p>You haven't created any jobs yet.</p>
            ) : (
              <div className="job-grid">
                {jobsAsClient.map((job) => (
                  <JobCard key={job.jobId.toString()} job={job} />
                ))}
              </div>
            )}
          </div>
        )}
        
        {activeTab === 'worker' && (
          <div>
            <h2>Jobs You're Working On</h2>
            {jobsAsWorker.length === 0 ? (
              <p>You're not assigned to any jobs yet.</p>
            ) : (
              <div className="job-grid">
                {jobsAsWorker.map((job) => (
                  <JobCard key={job.jobId.toString()} job={job} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;