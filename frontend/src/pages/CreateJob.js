import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ethers } from 'ethers';
import { useWallet } from '../hooks/useWallet';

function CreateJob() {
  const navigate = useNavigate();
  const { contract, isConnected } = useWallet();
  
  const [formData, setFormData] = useState({
    workerAddress: '',
    title: '',
    description: '',
    deadlineDays: '7'
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const validateForm = () => {
    if (!ethers.isAddress(formData.workerAddress)) {
      setError('Please enter a valid worker address');
      return false;
    }
    
    if (!formData.title.trim()) {
      setError('Please enter a job title');
      return false;
    }
    
    if (!formData.description.trim()) {
      setError('Please enter a job description');
      return false;
    }
    
    const days = parseInt(formData.deadlineDays);
    if (isNaN(days) || days < 1) {
      setError('Please enter a valid number of days (minimum 1)');
      return false;
    }
    
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!contract) {
      setError('Contract not initialized');
      return;
    }
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      // Calculate deadline timestamp (days from now)
      const deadlineInSeconds = Math.floor(Date.now() / 1000) + 
        (parseInt(formData.deadlineDays) * 24 * 60 * 60);
      
      const tx = await contract.createJob(
        formData.workerAddress,
        deadlineInSeconds,
        formData.title,
        formData.description
      );
      
      const receipt = await tx.wait();
      
      // Find the JobCreated event to get the job ID
      const event = receipt.logs.find(
        log => log.fragment && log.fragment.name === 'JobCreated'
      );
      
      if (event) {
        const jobId = event.args[0];
        navigate(`/job/${jobId}`);
      } else {
        navigate('/browse');
      }
      
    } catch (err) {
      console.error('Error creating job:', err);
      setError(err.message || 'Failed to create job. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="page-container">
        <h1>Create a Job</h1>
        <p>Please connect your wallet to create a job.</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <h1>Create a New Job</h1>
      
      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="workerAddress">Worker Address *</label>
            <input
              type="text"
              id="workerAddress"
              name="workerAddress"
              value={formData.workerAddress}
              onChange={handleChange}
              placeholder="0x..."
              required
            />
            <small>Enter the Ethereum address of the worker you want to hire</small>
          </div>
          
          <div className="form-group">
            <label htmlFor="title">Job Title *</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Build a DApp"
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="description">Job Description *</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="5"
              placeholder="Describe the work requirements, deliverables, and any other details..."
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="deadlineDays">Deadline (days) *</label>
            <input
              type="number"
              id="deadlineDays"
              name="deadlineDays"
              value={formData.deadlineDays}
              onChange={handleChange}
              min="1"
              max="365"
              required
            />
            <small>Number of days for the worker to complete the job</small>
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
              disabled={loading}
            >
              {loading ? 'Creating Job...' : 'Create Job'}
            </button>
            <button 
              type="button" 
              className="btn"
              onClick={() => navigate('/browse')}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
      
      <div className="info-box" style={{ marginTop: '2rem', padding: '1rem', background: '#f0f0f0', borderRadius: '8px' }}>
        <h3>📝 Next Steps:</h3>
        <ol>
          <li>Create the job - This will create a job listing</li>
          <li>Fund the job - After creation, you'll need to fund the escrow</li>
          <li>Worker submits work - The worker will submit their completed work</li>
          <li>Approve work - Review and approve to release payment</li>
        </ol>
      </div>
    </div>
  );
}

export default CreateJob;