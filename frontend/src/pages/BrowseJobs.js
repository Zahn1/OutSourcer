import React, { useState, useEffect } from 'react';
import JobCard from '../components/JobCard';
import { useWallet } from '../hooks/useWallet';

function BrowseJobs() {
  const { contract, isConnected } = useWallet();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (contract) {
      fetchJobs();
    } else {
      setLoading(false);
    }
  }, [contract]);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const jobCount = await contract.getJobCount();
      
      if (jobCount > 0) {
        const jobsData = await contract.getJobsByRange(0, jobCount);
        setJobs(jobsData);
      } else {
        setJobs([]);
      }
    } catch (err) {
      console.error('Error fetching jobs:', err);
      setError('Failed to load jobs. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="page-container">
        <h1>Browse Jobs</h1>
        <p>Please connect your wallet to view available jobs.</p>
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
        <h1>Browse Jobs</h1>
        <p className="error">{error}</p>
        <button onClick={fetchJobs} className="btn btn-primary">
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="page-container">
      <h1>Browse Jobs</h1>
      {jobs.length === 0 ? (
        <p>No jobs available at the moment.</p>
      ) : (
        <div className="job-grid">
          {jobs.map((job) => (
            <JobCard key={job.jobId.toString()} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}

export default BrowseJobs;