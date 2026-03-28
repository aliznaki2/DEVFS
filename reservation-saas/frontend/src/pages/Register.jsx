import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, UserPlus } from 'lucide-react';
import { api } from '../api';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const data = await api.register(email, password);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      nav('/dashboard');
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <Calendar color="var(--accent)" size={28} />
          <span>SaaSReserve</span>
        </div>
        <h1 className="auth-title">Create account</h1>
        <p className="auth-sub">
          Include <strong style={{color:'var(--accent)'}}>admin</strong> in your email to register as admin
        </p>

        <form onSubmit={submit}>
          <div className="field">
            <label>Email</label>
            <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoFocus />
          </div>
          <div className="field">
            <label>Password</label>
            <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
          </div>
          {err && <div className="err">{err}</div>}
          <button className="btn btn-primary btn-full" style={{ marginTop: '1.5rem' }} disabled={loading}>
            <UserPlus size={16} /> {loading ? 'Creating…' : 'Create Account'}
          </button>
        </form>

        <p className="auth-link">Already have an account? <Link to="/login">Sign in</Link></p>
      </div>
    </div>
  );
}
