import { useState } from 'react';
import { useWallet } from './hooks/useWallet';
import Header from './components/Header';
import ConnectPrompt from './components/ConnectPrompt';
import ClientDashboard from './components/ClientDashboard';
import WorkerDashboard from './components/WorkerDashboard';
import SupervisorDashboard from './components/SupervisorDashboard';
import JobBoard from './components/JobBoard';

const TABS = [
  { id: 'board',      label: '🗂 Job Board' },
  { id: 'client',     label: '💼 Client' },
  { id: 'worker',     label: '🔧 Worker' },
  { id: 'supervisor', label: '🔍 Supervisor' },
];

export default function App() {
  const wallet = useWallet();
  const [activeTab, setActiveTab] = useState('board');

  return (
    <div style={{ minHeight:'100vh', background:'#0a0c0f', color:'#e8ecf0', fontFamily:'system-ui,sans-serif' }}>
      <Header wallet={wallet} />
      {!wallet.account ? (
        <ConnectPrompt wallet={wallet} />
      ) : (
        <div style={{ maxWidth:1280, margin:'0 auto', padding:'32px 24px' }}>
          {!wallet.isCorrectNetwork && (
            <div style={{ background:'rgba(255,23,68,0.12)', border:'1px solid rgba(255,23,68,0.3)',
              borderLeft:'3px solid #ff1744', color:'#ff1744', borderRadius:6, padding:'12px 16px',
              marginBottom:24, fontSize:13 }}>
              ⚠️ Wrong network. Please switch to Hardhat Local (Chain ID 1337) in MetaMask.
              <button onClick={wallet.switchNetwork}
                style={{ marginLeft:12, background:'transparent', border:'1px solid #ff1744',
                  color:'#ff1744', borderRadius:6, padding:'4px 12px', cursor:'pointer', fontSize:12 }}>
                Switch Network
              </button>
            </div>
          )}
          <div style={{ display:'flex', gap:8, marginBottom:28, flexWrap:'wrap' }}>
            {TABS.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                style={{ padding:'10px 20px', borderRadius:8, fontWeight:700, fontSize:13, cursor:'pointer',
                  background: activeTab===tab.id ? 'rgba(0,229,255,0.12)' : '#161b22',
                  border: `1px solid ${activeTab===tab.id ? '#00e5ff' : '#2a3142'}`,
                  color: activeTab===tab.id ? '#00e5ff' : '#8892a4' }}>
                {tab.label}
              </button>
            ))}
          </div>
          {activeTab==='board'      && <JobBoard           wallet={wallet} />}
          {activeTab==='client'     && <ClientDashboard    wallet={wallet} />}
          {activeTab==='worker'     && <WorkerDashboard    wallet={wallet} />}
          {activeTab==='supervisor' && <SupervisorDashboard wallet={wallet} />}
        </div>
      )}
    </div>
  );
}