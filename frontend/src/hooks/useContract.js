import { useState, useCallback } from 'react';
import { ethers } from 'ethers';

let contractAddresses = {};
let JobMarketplaceABI = [];

try {
  contractAddresses = require('../contractAddresses.json');
  JobMarketplaceABI = require('../abi/JobMarketplace.json');
} catch {
  console.warn('Contract files not found. Run deploy script first.');
}

export const JobStatus = {
  0: 'OPEN', 1: 'ACCEPTED', 2: 'IN_PROGRESS', 3: 'COMPLETED',
  4: 'APPROVED', 5: 'PAID', 6: 'DISPUTED', 7: 'CANCELLED',
};

export const SkillLevelLabel = { 0: 'Beginner', 1: 'Intermediate', 2: 'Expert' };

export function shortAddr(addr) {
  if (!addr || addr === ethers.ZeroAddress) return '—';
  return `${addr.slice(0,6)}…${addr.slice(-4)}`;
}

export function formatEth(wei) {
  if (!wei) return '0';
  return parseFloat(ethers.formatEther(wei)).toFixed(4);
}

export function useContract(provider) {
  const [loading, setLoading] = useState(false);
  const [txHash,  setTxHash]  = useState(null);
  const [error,   setError]   = useState(null);

  const clearFeedback = () => { setTxHash(null); setError(null); };

  const getReadContract = useCallback(() => {
    if (!provider) return null;
    return new ethers.Contract(contractAddresses.JobMarketplace, JobMarketplaceABI, provider);
  }, [provider]);

  const getWriteContract = useCallback(async () => {
    if (!provider) return null;
    const signer = await provider.getSigner();
    return new ethers.Contract(contractAddresses.JobMarketplace, JobMarketplaceABI, signer);
  }, [provider]);

  const sendTx = useCallback(async (fn) => {
    clearFeedback(); setLoading(true);
    try {
      const tx = await fn();
      setTxHash(tx.hash);
      await tx.wait();
      return tx;
    } catch (err) {
      const msg = err?.reason || err?.data?.message || err?.message || 'Transaction failed';
      setError(msg); throw err;
    } finally { setLoading(false); }
  }, []);

  const registerWorker    = useCallback(async (name, skill, level, education) =>
    sendTx(async () => (await getWriteContract()).registerWorker(name, skill, Number(level), education)), [sendTx, getWriteContract]);

  const postJob           = useCallback(async (title, desc, skill, level, paymentEth) =>
    sendTx(async () => (await getWriteContract()).postJob(title, desc, skill, Number(level), { value: ethers.parseEther(paymentEth.toString()) })), [sendTx, getWriteContract]);

  const acceptJob         = useCallback(async (jobId) =>
    sendTx(async () => (await getWriteContract()).acceptJob(Number(jobId))), [sendTx, getWriteContract]);

  const assignSupervisor  = useCallback(async (jobId, addr) =>
    sendTx(async () => (await getWriteContract()).assignSupervisor(Number(jobId), addr)), [sendTx, getWriteContract]);

  const updateProgress    = useCallback(async (jobId, update) =>
    sendTx(async () => (await getWriteContract()).updateProgress(Number(jobId), update)), [sendTx, getWriteContract]);

  const markComplete      = useCallback(async (jobId) =>
    sendTx(async () => (await getWriteContract()).markComplete(Number(jobId))), [sendTx, getWriteContract]);

  const clientApprove     = useCallback(async (jobId) =>
    sendTx(async () => (await getWriteContract()).clientApprove(Number(jobId))), [sendTx, getWriteContract]);

  const supervisorApprove = useCallback(async (jobId) =>
    sendTx(async () => (await getWriteContract()).supervisorApprove(Number(jobId))), [sendTx, getWriteContract]);

  const raiseDispute      = useCallback(async (jobId) =>
    sendTx(async () => (await getWriteContract()).raiseDispute(Number(jobId))), [sendTx, getWriteContract]);

  const cancelJob         = useCallback(async (jobId) =>
    sendTx(async () => (await getWriteContract()).cancelJob(Number(jobId))), [sendTx, getWriteContract]);

  const getJob            = useCallback(async (jobId) => getReadContract()?.getJob(Number(jobId)), [getReadContract]);

  const getAllJobs         = useCallback(async () => {
    const contract = getReadContract();
    if (!contract) return [];
    const total = await contract.getTotalJobs();
    const jobs = [];
    for (let i = 1; i <= Number(total); i++) {
      try { jobs.push(await contract.getJob(i)); } catch {}
    }
    return jobs;
  }, [getReadContract]);

  const getProgressLogs   = useCallback(async (jobId) =>
    getReadContract()?.getProgressLogs(Number(jobId)) || [], [getReadContract]);

  const getWorkerProfile  = useCallback(async (address) =>
    getReadContract()?.getWorkerProfile(address), [getReadContract]);

  return {
    loading, txHash, error, clearFeedback,
    registerWorker, postJob, acceptJob, assignSupervisor, updateProgress,
    markComplete, clientApprove, supervisorApprove, raiseDispute, cancelJob,
    getJob, getAllJobs, getProgressLogs, getWorkerProfile,
  };
}
