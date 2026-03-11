import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ethers } from 'ethers';
import StatusBadge from '../components/StatusBadge';
import { useWallet } from '../hooks/useWallet';

function JobDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { contract, account, isConnected } = useWallet();
  
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (contract && id) {
      fetchJobDetails();
    }
  }, [contract, id]);

  const fetchJobDetails = async () => {
    try {
      setLoading(true);
      const jobData = await contract.getJob(id);
      setJob(jobData);
    } catch (err) {
      console.error('Error fetching job details:', err);
      setError('Failed to load job details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFundJob = async () => {
    if (!job || !contract) return;

    try {
      setActionLoading(true);
      const paymentAmount = prompt('Enter payment amount in ETH:');
      
      if (!paymentAmount) return;
      
      const amountInWei = ethers.parseEther(paymentAmount);
      
      const tx = await contract.fundJob(id, {
        value: amountInWei
      });
      
      await tx.wait();
      await fetchJobDetails();
    } catch (err) {
      console.error('Error funding job:', err);
      setError('Failed to fund job. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveWork = async () => {
    if (!job || !contract) return;

    try {
      setActionLoading(true);
      
      const tx = await contract.approveWork(id);
      await tx.wait();
      await fetchJobDetails();
    } catch (err) {
      console.error('Error approving work:', err);
      setError('Failed to approve work. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleWithdrawAfterDeadline = async () => {
    if (!job || !contract) return;

    try {
      setActionLoading(true);
      
      const tx = await contract.withdrawAfterDeadline(id);
      await tx.wait();
      await fetchJobDetails();
    } catch (err) {
      console.error('Error withdrawing funds:', err);
      setError('Failed to withdraw funds. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const formatPayment = (payment) => {
    return ethers.formatEther(payment || '0');
  };

  const formatDeadline = (timestamp) => {
    if (!timestamp) return 'No deadline';
    const date = new Date(Number(timestamp) * 1000);
    return date.toLocaleString();
  };

  const isDeadlinePassed = () => {
    if (!job || !job.deadline) return false;
    return Date.now() / 1000 > Number(job.deadline);
  };

  const canFund = () => {
    return job && 
           Number(job.status) === 0 && 
           job.client?.toLowerCase() === account?.toLowerCase();
  };

  const canSubmitWork = () => {
    return job && 
           Number(job.status) === 1 && 
           job.worker?.toLowerCase() === account?.toLowerCase() &&
           !isDeadlinePassed();
  };

  const canApprove = () => {
    return job && 
           Number(job.status) === 2 && 
           job.client?.toLowerCase() === account?.toLowerCase();
  };

  const canWithdrawAfterDeadline = () => {
    return job && 
           Number(job.status) === 2 && 
           job.worker?.toLowerCase() === account?.toLowerCase() &&
           isDeadlinePassed();
  };

  if (!isConnected) {
    return (
      <div className="page-container">
        <h1>Job Details</h1>
        <p>Please connect your wallet to view job details.</p>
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

  if (error || !job) {
    return (
      <div className="page-container">
        <h1>Job Details</h1>
        <p className="error">{error || 'Job not found'}</p>
        <Link to="/browse" className="btn btn-primary">
          Back to Browse
        </Link>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="job-details">
        <div className="job-header">
          <h1>{job.title || 'Untitled Job'}</h1>
          <StatusBadge status={job.status} />
        </div>

        <div className="job-info">
          <p><strong>Job ID:</strong> {job.jobId?.toString()}</p>
          <p><strong>Client:</strong> {job.client}</p>
          <p><strong>Worker:</strong> {job.worker || 'Not assigned'}</p>
          <p><strong>Payment:</strong> {formatPayment(job.payment)} ETH</p>
          <p><strong>Deadline:</strong> {formatDeadline(job.deadline)}</p>
          {job.deadline && (
            <p><strong>Status:</strong> {isDeadlinePassed() ? '⏰ Deadline passed' : '✓ Within deadline'}</p>
          )}
        </div>

        <div className="job-description">
          <h3>Description</h3>
          <p>{job.description || 'No description provided'}</p>
        </div>

        {job.workSubmission && (
          <div className="work-submission">
            <h3>Work Submission</h3>
            <p>{job.workSubmission}</p>
          </div>
        )}

        <div className="job-actions">
          {canFund() && (
            <button 
              onClick={handleFundJob} 
              className="btn btn-success"
              disabled={actionLoading}
            >
              {actionLoading ? 'Processing...' : 'Fund Job'}
            </button>
          )}

          {canSubmitWork() && (
            <Link to={`/submit/${id}`} className="btn btn-primary">
              Submit Work
            </Link>
          )}

          {canApprove() && (
            <button 
              onClick={handleApproveWork} 
              className="btn btn-success"
              disabled={actionLoading}
            >
              {actionLoading ? 'Processing...' : 'Approve Work'}
            </button>
          )}

          {canWithdrawAfterDeadline() && (
            <button 
              onClick={handleWithdrawAfterDeadline} 
              className="btn btn-warning"
              disabled={actionLoading}
            >
              {actionLoading ? 'Processing...' : 'Withdraw Funds'}
            </button>
          )}

          <Link to="/browse" className="btn btn-primary">
            Back to Browse
          </Link>
        </div>
      </div>
    </div>
  );
}

export default JobDetails;