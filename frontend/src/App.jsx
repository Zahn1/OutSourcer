import { useState } from 'react';
import { AuthProvider, useAuth } from './auth/AuthContext';
import OnboardingFlow from './dashboards/OnboardingFlow';
import GuestPage      from './dashboards/GuestPage';
import WorkerDashboard     from './dashboards/WorkerDashboard';
import ClientDashboard     from './dashboards/ClientDashboard';
import SupervisorDashboard from './dashboards/SupervisorDashboard';

function AppRouter() {
  const { user, role, loading } = useAuth();
  const [showOnboarding, setShowOnboarding] = useState(false);

  if (loading) return (
    <div style={{ minHeight:'100vh', background:'#0a0a0f', display:'flex', alignItems:'center', justifyContent:'center', flexDirection:'column', gap:16 }}>
      <div style={{ width:40, height:40, borderRadius:'50%', border:'3px solid rgba(99,102,241,0.2)', borderTop:'3px solid #6366f1', animation:'spin 0.8s linear infinite' }} />
      <div style={{ color:'rgba(255,255,255,0.4)', fontSize:14 }}>Loading OutSourcer…</div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (!user) {
    if (showOnboarding) return <OnboardingFlow onComplete={() => setShowOnboarding(false)} />;
    return <GuestPage onSignUp={() => setShowOnboarding(true)} />;
  }

  if (!role) return <OnboardingFlow onComplete={() => {}} />;

  if (role === 'worker')     return <WorkerDashboard />;
  if (role === 'client')     return <ClientDashboard />;
  if (role === 'supervisor') return <SupervisorDashboard />;

  return <GuestPage onSignUp={() => {}} />;
}

export default function App() {
  return <AuthProvider><AppRouter /></AuthProvider>;
}
