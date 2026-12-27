import { useState } from 'react';
import { useAuth } from '../AuthContext';

export default function Auth() {
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reach the server');
    }
    setLoading(false);
  };

  return (
    <div className="container auth">
      <h1>🚌 Campus Shuttle</h1>
      <p className="muted">See where the shuttle is and request a pickup.</p>
      <form className="card" onSubmit={submit}>
        <h3>{isRegister ? 'Student sign up' : 'Log in'}</h3>
        {isRegister && (
          <input name="name" placeholder="Name" value={form.name} onChange={change} required />
        )}
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} required />
        <input name="password" type="password" placeholder="Password" value={form.password} onChange={change} required />
        {error && <p className="msg">{error}</p>}
        <button disabled={loading}>{loading ? 'Please wait...' : isRegister ? 'Sign up' : 'Log in'}</button>
        <button type="button" className="link" onClick={() => setIsRegister(!isRegister)}>
          {isRegister ? 'Already have an account? Log in' : 'New student? Sign up'}
        </button>
      </form>
    </div>
  );
}