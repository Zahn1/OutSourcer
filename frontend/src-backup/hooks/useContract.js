import { useState, useCallback } from 'react';
import { ethers } from 'ethers';

export const JobStatus = {
  0: 'OPEN', 1: 'ACCEPTED', 2: 'IN_PROGRESS',
  3: 'COMPLETED', 4: 'APPROVED', 5: 'PAID', 6: 'DISPUTED',
};

export const SkillLevelLabel = { 0: 'Beginner', 1: 'Intermediate', 2: 'Expert' };

export function shortAddr(addr) {
  if (!addr || addr === ethers.ZeroAddress) return '—';
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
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

  const getAddresses = () => {
    try {
      return require('../contractAddresses.json');
    } catch { return {}; }
  };

  const getABI = () => {
    try {
      return require('../abi/JobMarketplace.json');
    } catch { return []; }
  };

  const getReadContract = useCallback(() => {
    if (!provider) return null;
    const addresses = getAddresses();
    const abi = getABI();
    if (!addresses.JobMarketplace) return null;
    return new ethers.Contract(addresses.JobMarketplace, abi, provider);
  }, [provider]);

  const getWriteContract = useCallback(async () => {
    if (!provider) return null;
    const addresses = getAddresses();
    const abi = getABI();
    if (!addresses.JobMarketplace) return null;
    const signer = await provider.getSigner();
    return new ethers.Contract(addresses.JobMarketplace, abi, signer);
  }, [provider]);

  const sendTx = useCallback(async (fn) => {
    clearFeedback();
    setLoading(true);
    try {
      const tx = await fn();
      setTxHash(tx.hash);
      await tx.wait();
      return tx;
    } catch (err) {
      const msg = err?.reason || err?.data?.message || err?.message || 'Transaction failed';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const registerWorker = useCallback(async (name, skill, level, education) => {
    return sendTx(async () => {
      const contract = await getWriteContract();
      return contract.registerWorker(name, skill, Number(level), education);
    });
  }, [sendTx, getWriteContract]);

  const postJob = useCallback(async (title, description, skill, level, paymentEth) => {
    return sendTx(async () => {
      const contract = await getWriteContract();
      const value = ethers.parseEther(paymentEth.toString());
      return contract.postJob(title, description, skill, Number(level), { value });
    });
  }, [sendTx, getWriteContract]);

  const acceptJob = useCallback(async (jobId) => {
    return sendTx(async () => {
      const contract = await getWriteContract();
      return contract.acceptJob(Number(jobId));
    });
  }, [sendTx, getWriteContract]);

  const assignSupervisor = useCallback(async (jobId, supervisorAddr) => {
    return sendTx(async () => {
      const contract = await getWriteContract();
      return contract.assignSupervisor(Number(jobId), supervisorAddr);
    });
  }, [sendTx, getWriteContract]);

  const updateProgress = useCallback(async (jobId, update) => {
    return sendTx(async () => {
      const contract = await getWriteContract();
      return contract.updateProgress(Number(jobId), update);
    });
  }, [sendTx, getWriteContract]);

  const markComplete = useCallback(async (jobId) => {
    return sendTx(async () => {
      const contract = await getWriteContract();
      return contract.markComplete(Number(jobId));
    });
  }, [sendTx, getWriteContract]);

  const clientApprove = useCallback(async (jobId) => {
    return sendTx(async () => {
      const contract = await getWriteContract();
      return contract.clientApprove(Number(jobId));
    });
  }, [sendTx, getWriteContract]);

  const supervisorApprove = useCallback(async (jobId) => {
    return sendTx(async () => {
      const contract = await getWriteContract();
      return contract.supervisorApprove(Number(jobId));
    });
  }, [sendTx, getWriteContract]);

  const raiseDispute = useCallback(async (jobId) => {
    return sendTx(async () => {
      const contract = await getWriteContract();
      return contract.raiseDispute(Number(jobId));
    });
  }, [sendTx, getWriteContract]);

  const cancelJob = useCallback(async (jobId) => {
    return sendTx(async () => {
      const contract = await getWriteContract();
      return contract.cancelJob(Number(jobId));
    });
  }, [sendTx, getWriteContract]);

  const getJob = useCallback(async (jobId) => {
    const contract = getReadContract();
    if (!contract) return null;
    return contract.getJob(Number(jobId));
  }, [getReadContract]);

  const getAllJobs = useCallback(async () => {
    const contract = getReadContract();
    if (!contract) return [];
    const total = await contract.getTotalJobs();
    const jobs = [];
    for (let i = 1; i <= Number(total); i++) {
      try {
        const job = await contract.getJob(i);
        jobs.push(job);
      } catch { }
    }
    return jobs;
  }, [getReadContract]);

  const getProgressLogs = useCallback(async (jobId) => {
    const contract = getReadContract();
    if (!contract) return [];
    return contract.getProgressLogs(Number(jobId));
  }, [getReadContract]);

  const getWorkerProfile = useCallback(async (address) => {
    const contract = getReadContract();
    if (!contract) return null;
    return contract.getWorkerProfile(address);
  }, [getReadContract]);

  return {
    loading, txHash, error, clearFeedback,
    registerWorker, postJob, acceptJob,
    assignSupervisor, updateProgress, markComplete,
    clientApprove, supervisorApprove, raiseDispute, cancelJob,
    getJob, getAllJobs, getProgressLogs, getWorkerProfile,
  };
}