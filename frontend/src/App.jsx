import { useState } from 'react';
import { useWallet } from './hooks/useWallet';
import Navbar from './components/Navbar';
import ConnectScreen from './components/ConnectScreen';
import HomePage from './components/HomePage';
import FindWorkPage from './components/FindWorkPage';
import HirePage from './components/HirePage';
import ClientDashboard from './components/ClientDashboard';
import WorkerDashboard from './components/WorkerDashboard';
import SupervisorDashboard from './components/SupervisorDashboard';
import Footer from './components/Footer';

export default function App() {
  const wallet = useWallet();
  const [page, setPage] = useState('home');

  const needsWallet = ['client','worker','supervisor'].includes(page) && !wallet.account;

  if (needsWallet) return <ConnectScreen wallet={wallet} />;

  return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column' }}>
      <Navbar wallet={wallet} page={page} setPage={setPage} />
      <main style={{ flex:1 }}>
        {page === 'home'       && <HomePage        wallet={wallet} setPage={setPage} />}
        {page === 'find-work'  && <FindWorkPage     wallet={wallet} setPage={setPage} />}
        {page === 'hire'       && <HirePage         wallet={wallet} />}
        {page === 'client'     && <ClientDashboard  wallet={wallet} />}
        {page === 'worker'     && <WorkerDashboard  wallet={wallet} />}
        {page === 'supervisor' && <SupervisorDashboard wallet={wallet} />}
      </main>
      <Footer />
    </div>
  );
}
