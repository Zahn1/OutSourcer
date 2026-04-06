import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';

const HARDHAT_CHAIN_ID = '0x539'; // 1337

export function useWallet() {
  const [provider,   setProvider]   = useState(null);
  const [account,    setAccount]    = useState(null);
  const [balance,    setBalance]    = useState('0');
  const [chainId,    setChainId]    = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [error,      setError]      = useState(null);

  const isMetaMask = typeof window !== 'undefined' && Boolean(window.ethereum);

  const refreshBalance = useCallback(async (prov, addr) => {
    if (!prov || !addr) return;
    try {
      const bal = await prov.getBalance(addr);
      setBalance(parseFloat(ethers.formatEther(bal)).toFixed(4));
    } catch {}
  }, []);

  const connect = useCallback(async () => {
    if (!isMetaMask) { setError('MetaMask not installed.'); return; }
    setConnecting(true); setError(null);
    try {
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      const prov     = new ethers.BrowserProvider(window.ethereum);
      const network  = await prov.getNetwork();
      setProvider(prov);
      setAccount(accounts[0]);
      setChainId(Number(network.chainId));
      await refreshBalance(prov, accounts[0]);
    } catch (e) {
      setError(e.message || 'Failed to connect');
    } finally {
      setConnecting(false);
    }
  }, [isMetaMask, refreshBalance]);

  const switchNetwork = useCallback(async () => {
    try {
      await window.ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: HARDHAT_CHAIN_ID }] });
    } catch (e) {
      if (e.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{ chainId: HARDHAT_CHAIN_ID, chainName: 'Hardhat Local', nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 }, rpcUrls: ['http://127.0.0.1:8545'] }],
        });
      }
    }
  }, []);

  useEffect(() => {
    if (!window.ethereum) return;
    const onAccountsChanged = async (accounts) => {
      if (accounts.length === 0) { setAccount(null); setBalance('0'); setProvider(null); }
      else { setAccount(accounts[0]); if (provider) await refreshBalance(provider, accounts[0]); }
    };
    const onChainChanged = (id) => { setChainId(parseInt(id, 16)); window.location.reload(); };
    window.ethereum.on('accountsChanged', onAccountsChanged);
    window.ethereum.on('chainChanged',    onChainChanged);
    return () => {
      window.ethereum.removeListener('accountsChanged', onAccountsChanged);
      window.ethereum.removeListener('chainChanged',    onChainChanged);
    };
  }, [provider, refreshBalance]);

  return {
    provider, account, balance, chainId, connecting, error,
    isMetaMask,
    isCorrectNetwork: chainId === 1337,
    shortAccount: account ? `${account.slice(0,6)}…${account.slice(-4)}` : null,
    connect, switchNetwork,
    refreshBalance: () => refreshBalance(provider, account),
  };
}
