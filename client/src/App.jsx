import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Auth from './pages/Auth';
import Driver from './pages/Driver';
import Student from './pages/Student';

const home = (user) => (user.role === 'driver' ? '/driver' : '/student');

function Guard({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (user.role !== role) return <Navigate to={home(user)} replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={home(user)} replace /> : <Auth />} />
      <Route path="/driver" element={<Guard role="driver"><Driver /></Guard>} />
      <Route path="/student" element={<Guard role="student"><Student /></Guard>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}