import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import { DollarSign, Clock, ArrowRight } from 'lucide-react';

const MyAgreements = () => {
  const { token, user } = useAuth();
  const [agreements, setAgreements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAgreements = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${BACKEND_URL}/api/agreements/my`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to retrieve agreements.');
        setAgreements(json.agreements);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAgreements();
  }, [token]);

  const statusBadgeClass = (status) => {
    if (status === 'active') return 'badge-completed';
    if (status === 'completed') return 'badge-completed';
    return 'badge-danger';
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard-content">
        <div className="page-header" style={{ marginBottom: '1.5rem' }}>
          <h1 className="page-title">My Agreements</h1>
          <p className="page-subtitle">
            {user?.role === 'client'
              ? 'View frozen terms for accepted freelancer proposals.'
              : 'View confirmed project agreements with clients.'}
          </p>
        </div>

        {error && (
          <div style={{
            backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)',
            border: '1px solid var(--color-danger)', padding: '1rem',
            borderRadius: 'var(--border-radius-md)', marginBottom: '1.5rem'
          }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <p>Loading your agreements...</p>
          </div>
        ) : agreements.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '4rem 2rem',
            backgroundColor: 'var(--bg-primary)', border: '1px dashed var(--border-color)',
            borderRadius: 'var(--border-radius-lg)'
          }}>
            <h3>No Agreements Yet</h3>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
              {user?.role === 'client'
                ? 'Accept a freelancer proposal to create your first project agreement.'
                : 'Once a client accepts your offer, the agreement will appear here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-2" style={{ gap: '1.5rem' }}>
            {agreements.map((agreement) => (
              <div key={agreement._id} className="card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <span className="badge badge-active" style={{ fontSize: '0.7rem' }}>{agreement.category}</span>
                  <span className={`badge ${statusBadgeClass(agreement.status)}`} style={{ textTransform: 'uppercase', fontSize: '0.7rem' }}>
                    {agreement.status}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--secondary-color)' }}>
                  {agreement.title}
                </h3>

                <p style={{
                  color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.4,
                  marginBottom: '1.25rem', display: '-webkit-box', WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical', overflow: 'hidden', textOverflow: 'ellipsis'
                }}>
                  {agreement.description}
                </p>

                <div style={{
                  display: 'flex', gap: '1.5rem', marginBottom: '1rem', fontSize: '0.85rem',
                  color: 'var(--text-secondary)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <DollarSign size={14} color="var(--primary-color)" />
                    <span style={{ fontWeight: 700, color: 'var(--primary-color)' }}>
                      ₹{Number(agreement.agreedPrice).toLocaleString()}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Clock size={14} />
                    <span>{agreement.agreedDeliveryTime} Days</span>
                  </div>
                </div>

                <div style={{
                  borderTop: '1px solid var(--border-color)', paddingTop: '1rem', marginTop: 'auto',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {user?.role === 'client'
                      ? `Freelancer: ${agreement.freelancer?.name || 'N/A'}`
                      : `Client: ${agreement.client?.name || 'N/A'}`}
                  </span>
                  <Link
                    to={`/agreements/${agreement._id}`}
                    className="btn btn-secondary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                  >
                    View Details <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default MyAgreements;
