import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Splash from './pages/Splash';
import BrowseJobs from './pages/BrowseJobs';
import JobDetails from './pages/JobDetails';
import CreateJob from './pages/CreateJob';
import Dashboard from './pages/Dashboard';
import SubmitWork from './pages/SubmitWork';
import Profile from './pages/Profile';
import { WalletProvider } from './hooks/useWallet';

function App() {
  return (
    <WalletProvider>
      <Router>
        <div className="app">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Splash />} />
              <Route path="/browse" element={<BrowseJobs />} />
              <Route path="/job/:id" element={<JobDetails />} />
              <Route path="/create" element={<CreateJob />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/submit/:id" element={<SubmitWork />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </main>
        </div>
      </Router>
    </WalletProvider>
  );
}

export default App;