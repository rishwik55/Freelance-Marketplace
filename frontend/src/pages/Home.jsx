import React from 'react';
import { Link } from 'react-router-dom';
import { Award, Zap, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { user } = useAuth();

  const renderHeroActions = () => {
    if (!user) {
      return (
        <>
          <Link to="/register" className="btn btn-primary">Get Started</Link>
          <Link to="/login" className="btn btn-secondary">Sign In to Browse</Link>
        </>
      );
    }
    if (user.role === 'client') {
      return (
        <>
          <Link to="/client/dashboard" className="btn btn-primary">Go to Dashboard</Link>
          <Link to="/client/gigs" className="btn btn-secondary">Browse Services</Link>
        </>
      );
    }
    if (user.role === 'freelancer') {
      return (
        <>
          <Link to="/freelancer/dashboard" className="btn btn-primary">Go to Dashboard</Link>
          <Link to="/freelancer/projects" className="btn btn-secondary">Browse Open Projects</Link>
        </>
      );
    }
    if (user.role === 'admin') {
      return (
        <Link to="/admin/dashboard" className="btn btn-primary">Open Admin Console</Link>
      );
    }
    return <Link to="/register" className="btn btn-primary">Get Started</Link>;
  };

  return (
    <div className="container">
      {/* Hero Section */}
      <section style={{
        textAlign: 'center',
        padding: '4rem 1.5rem',
        backgroundColor: 'var(--bg-primary)',
        borderRadius: 'var(--border-radius-lg)',
        boxShadow: 'var(--shadow-sm)',
        border: '1px solid var(--border-color)',
        marginBottom: '3rem'
      }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--secondary-color)', marginBottom: '1rem' }}>
          Collaborate Effortlessly on <span style={{ color: 'var(--primary-color)' }}>Project Work</span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', maxWidth: '600px', margin: '0 auto 2rem auto' }}>
          Connect clients with skilled freelancers, manage milestones under secure simulated escrow, and write clean requirements with AI.
        </p>
        
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          {renderHeroActions()}
        </div>
      </section>

      {/* Feature Section */}
      <h2 style={{ textAlign: 'center', fontSize: '1.75rem', fontWeight: 700, marginBottom: '2rem' }}>How it Works</h2>
      
      <div className="grid grid-3">
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{
            background: 'var(--primary-light)',
            color: 'var(--primary-color)',
            width: '45px',
            height: '45px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '0.5rem'
          }}>
            <Zap size={20} />
          </div>
          <h3 className="card-title">AI Job Description Setup</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Draft rich, complete scope requirements in seconds using our integrated AI generation module.
          </p>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{
            background: 'var(--color-success-light)',
            color: 'var(--color-success)',
            width: '45px',
            height: '45px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '0.5rem'
          }}>
            <ShieldCheck size={20} />
          </div>
          <h3 className="card-title">Frozen Agreements & Escrow</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Contract terms are locked in dynamic snapshots. Payments are securely simulated in escrow status.
          </p>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{
            background: 'var(--color-info-light)',
            color: 'var(--color-info)',
            width: '45px',
            height: '45px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '0.5rem'
          }}>
            <Award size={20} />
          </div>
          <h3 className="card-title">Change Requests & Disputes</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Request budget/deadline modifications transparently, or resolve design disagreements via the Admin console.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Home;
