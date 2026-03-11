import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useWallet } from '../hooks/useWallet';

function SubmitWork() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { contract, account, isConnected } = useWallet();
  
  const [job, setJob] = useState(null);
  const [submission, setSubmission] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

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
      
      // Verify that the connected wallet is the worker
      if (jobData.worker?.toLowerCase() !== account?.toLowerCase()) {
        setError('You are not assigned as the worker for this job');
      }
      
      // Verify job is in funded state
      if (Number(jobData.status) !== 1) {
        setError('This job is not ready for work submission');
      }
      
    } catch (err) {
      console.error('Error fetching job details:', err);
      setError('Failed to load job details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!contract || !job) return;
    
    if (!submission.trim()) {
      setError('Please enter your work submission');
      return;
    }
    
    setSubmitting(true);
    setError(null);
    
    try {
      const tx = await contract.submitWork(id, submission);
      await tx.wait();
      
      // Navigate back to job details
      navigate(`/job/${id}`);
      
    } catch (err) {
      console.error('Error submitting work:', err);
      setError(err.message || 'Failed to submit work. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="page-container">
        <h1>Submit Work</h1>
        <p>Please connect your wallet to submit work.</p>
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

  if (error && !job) {
    return (
      <div className="page-container">
        <h1>Submit Work</h1>
        <p className="error">{error}</p>
        <button onClick={() => navigate('/browse')} className="btn btn-primary">
          Back to Browse
        </button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <h1>Submit Work</h1>
        <div className="error-message" style={{ color: 'red', marginBottom: '1rem' }}>
          {error}
        </div>
        <button onClick={() => navigate(`/job/${id}`)} className="btn btn-primary">
          Back to Job Details
        </button>
      </div>
    );
  }

  return (
    <div className="page-container">
      <h1>Submit Work</h1>
      
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h3>Job: {job?.title}</h3>
        <p>{job?.description}</p>
      </div>
      
      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="submission">Work Submission *</label>
            <textarea
              id="submission"
              value={submission}
              onChange={(e) => setSubmission(e.target.value)}
              rows="10"
              placeholder="Describe the work you've completed, include links to deliverables, or provide any other relevant information..."
              required
            />
          </div>
          
          {error && (
            <div className="error-message" style={{ color: 'red', marginBottom: '1rem' }}>
              {error}
            </div>
          )}
          
          <div className="form-actions">
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Work'}
            </button>
            <button 
              type="button" 
              className="btn"
              onClick={() => navigate(`/job/${id}`)}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
      
      <div className="info-box" style={{ marginTop: '2rem', padding: '1rem', background: '#f0f0f0', borderRadius: '8px' }}>
        <h3>📝 Important Notes:</h3>
        <ul>
          <li>Once submitted, the client will review your work</li>
          <li>The client has until the deadline to approve or reject</li>
          <li>If the client doesn't respond by the deadline, you can withdraw the funds automatically</li>
        </ul>
      </div>
    </div>
  );
}

export default SubmitWork;