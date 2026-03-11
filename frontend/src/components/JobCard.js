import React from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';
import { ethers } from 'ethers';

function JobCard({ job }) {
  const formatPayment = (payment) => {
    return ethers.formatEther(payment || '0');
  };

  const formatDeadline = (timestamp) => {
    if (!timestamp) return 'No deadline';
    const date = new Date(Number(timestamp) * 1000);
    return date.toLocaleDateString();
  };

  return (
    <div className="card job-card">
      <h3>{job.title || 'Untitled Job'}</h3>
      <p className="job-description">
        {(job.description || '').substring(0, 100)}
        {job.description && job.description.length > 100 ? '...' : ''}
      </p>
      
      <div className="job-details">
        <p><strong>Payment:</strong> {formatPayment(job.payment)} ETH</p>
        <p><strong>Deadline:</strong> {formatDeadline(job.deadline)}</p>
        <p><strong>Worker:</strong> {job.worker ? 
          `${job.worker.substring(0, 6)}...${job.worker.substring(job.worker.length - 4)}` : 
          'Not assigned'
        }</p>
      </div>
      
      <div className="job-footer">
        <StatusBadge status={job.status} />
        <Link to={`/job/${job.jobId}`} className="btn btn-primary">
          View Details
        </Link>
      </div>
    </div>
  );
}

export default JobCard;