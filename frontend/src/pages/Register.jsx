import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserPlus, User, Mail, Lock, Shield } from 'lucide-react';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('client');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [validationError, setValidationError] = useState('');
  const { register, user, loading, error, setError } = useAuth();
  const navigate = useNavigate();

  // Clear errors when entering page
  useEffect(() => {
    setError(null);
    setValidationError('');
  }, [setError]);

  const redirectUser = useCallback((userRole) => {
    if (userRole === 'client') {
      navigate('/client/dashboard');
    } else if (userRole === 'freelancer') {
      navigate('/freelancer/dashboard');
    } else if (userRole === 'admin') {
      navigate('/admin/dashboard');
    } else {
      navigate('/');
    }
  }, [navigate]);

  // Redirect if user logs in/registers
  useEffect(() => {
    if (user) {
      redirectUser(user.role);
    }
  }, [user, redirectUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    // Frontend validations
    if (!name || !email || !password || !confirmPassword || !role) {
      setValidationError('All fields are required.');
      return;
    }

    if (password !== confirmPassword) {
      setValidationError('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setValidationError('Password must be at least 6 characters long.');
      return;
    }

    try {
      // Upon successful registration, AuthContext automatically performs an auto-login
      const registeredUser = await register(name, email, password, confirmPassword, role);
      redirectUser(registeredUser.role);
    } catch {
      // Error handled by AuthContext
    }
  };

  return (
    <div className="container" style={{ display: 'flex', justifyContent: 'center', padding: '4rem 1.5rem' }}>
      <div className="card" style={{ width: '100%', maxWidth: '450px' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
          <div style={{
            background: 'var(--primary-light)',
            color: 'var(--primary-color)',
            width: '50px',
            height: '50px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <UserPlus size={28} />
          </div>
        </div>

        <h2 style={{ textAlign: 'center', marginBottom: '0.25rem', fontWeight: 700 }}>Create Account</h2>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          Register to collaborate on client-freelancer projects.
        </p>

        {/* Display validation or server error */}
        {(validationError || error) && (
          <div style={{
            backgroundColor: 'var(--color-danger-light)',
            color: 'var(--color-danger)',
            border: '1px solid var(--color-danger)',
            borderRadius: 'var(--border-radius-sm)',
            padding: '0.75rem',
            fontSize: '0.875rem',
            fontWeight: 500,
            marginBottom: '1.25rem'
          }}>
            {validationError || error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <User size={14} /> Full Name
            </label>
            <input 
              type="text" 
              className="form-control" 
              placeholder="John Doe" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Mail size={14} /> Email Address
            </label>
            <input 
              type="email" 
              className="form-control" 
              placeholder="name@example.com" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Shield size={14} /> Account Type
            </label>
            <select 
              className="form-control" 
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={loading}
              required
            >
              <option value="client">Client (Post projects / Hire freelancers)</option>
              <option value="freelancer">Freelancer (Send offers / List services)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Lock size={14} /> Password
            </label>
            <input 
              type="password" 
              className="form-control" 
              placeholder="At least 6 characters" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Lock size={14} /> Confirm Password
            </label>
            <input 
              type="password" 
              className="form-control" 
              placeholder="Repeat your password" 
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', cursor: loading ? 'not-allowed' : 'pointer' }} 
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '1.5rem' }}>
          Already have an account? <Link to="/login" style={{ fontWeight: 600 }}>Login here</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
