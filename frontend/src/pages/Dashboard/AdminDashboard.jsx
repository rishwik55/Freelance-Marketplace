import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from '../../components/Sidebar';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { CheckCircle2, User, Gavel, XCircle, ExternalLink } from 'lucide-react';

const AdminDashboard = () => {
  const { user, token } = useAuth();
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [resolutionError, setResolutionError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchDisputes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/disputes`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to retrieve disputes.');
      }
      setDisputes(json.disputes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchDisputes();
    }
  }, [token, fetchDisputes]);

  const handleResolve = async (status) => {
    if (!adminNotes || adminNotes.trim().length < 10) {
      setResolutionError('Admin resolution notes are required and must be at least 10 characters long.');
      return;
    }

    setActionLoading(true);
    setResolutionError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/disputes/${selectedDispute._id}/resolve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status, adminNotes: adminNotes.trim() })
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to resolve dispute.');
      }
      // Update dispute list
      setDisputes(disputes.map(d => d._id === selectedDispute._id ? json.dispute : d));
      setSelectedDispute(null);
      setAdminNotes('');
      setResolutionError(null);
      // Refresh list to update populated order fields if needed
      fetchDisputes();
    } catch (err) {
      setResolutionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Stats calculations
  const activeDisputesCount = disputes.filter(d => d.status === 'open').length;
  const resolvedCount = disputes.filter(d => d.status !== 'open').length;
  const escrowUnderAudit = disputes
    .filter(d => d.status === 'open')
    .reduce((sum, d) => sum + (d.order?.amount || 0), 0);

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard-content">
        <div className="page-header">
          <h1 className="page-title">Admin Dispute Resolution Console</h1>
          <p className="page-subtitle">Welcome, <span style={{ fontWeight: 600, color: 'var(--primary-color)' }}>{user?.name || 'Admin'}</span>! Audit agreements and settle disputes.</p>
        </div>

        {error && (
          <div style={{
            backgroundColor: 'var(--color-danger-light)',
            color: 'var(--color-danger)',
            border: '1px solid var(--color-danger)',
            padding: '1rem 1.25rem',
            borderRadius: 'var(--border-radius-md)',
            marginBottom: '1.5rem',
            fontSize: '0.9rem'
          }}>
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* Live Stats Cards */}
        <div className="grid grid-4" style={{ marginBottom: '2.5rem' }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Active Disputes</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-danger)' }}>{activeDisputesCount}</span>
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Total Cases Filed</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800 }}>{disputes.length}</span>
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Escrow Under Audit</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-warning)' }}>₹{escrowUnderAudit.toLocaleString()}</span>
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Disputes Resolved</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-success)' }}>{resolvedCount}</span>
          </div>
        </div>

        {/* Selected Dispute Detail View Modal / Panel */}
        {selectedDispute && (
          <div className="card" style={{ padding: '2rem', marginBottom: '2.5rem', border: '2px solid var(--color-warning)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <span className="badge badge-danger" style={{ textTransform: 'uppercase', marginBottom: '0.5rem' }}>Dispute Detail View</span>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 800 }}>
                  Order for: {selectedDispute.order?.project?.title || 'Milestone Contract'}
                </h3>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Dispute ID: {selectedDispute._id}
                </span>
              </div>
              <button 
                onClick={() => { setSelectedDispute(null); setResolutionError(null); }} 
                className="btn btn-secondary btn-sm"
                style={{ padding: '4px 10px' }}
              >
                Close Panel
              </button>
            </div>

            <div className="grid grid-2" style={{ gap: '1.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
              <div>
                <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Client Owner</h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <User size={16} color="var(--text-secondary)" />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.95rem' }}>{selectedDispute.order?.client?.name}</strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{selectedDispute.order?.client?.email}</span>
                  </div>
                </div>
              </div>
              <div>
                <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Assigned Freelancer</h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <User size={16} color="var(--text-secondary)" />
                  <div>
                    <strong style={{ display: 'block', fontSize: '0.95rem' }}>{selectedDispute.order?.freelancer?.name}</strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{selectedDispute.order?.freelancer?.email}</span>
                  </div>
                </div>
              </div>
            </div>

            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem',
              backgroundColor: 'var(--bg-secondary)', padding: '1rem', borderRadius: 'var(--border-radius-md)',
              border: '1px solid var(--border-color)', marginBottom: '1.5rem'
            }}>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Escrow Amount Locked</span>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-color)' }}>
                  ₹{(selectedDispute.order?.amount || 0).toLocaleString()}
                </span>
              </div>
              <div>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Filed By</span>
                <span style={{ fontSize: '0.95rem', fontWeight: 600 }}>
                  {selectedDispute.raisedBy?.name} ({selectedDispute.raisedBy?.role})
                </span>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.5rem' }}>Claim / Reason Filed:</h4>
              <p style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1rem' }}>
                {selectedDispute.reason}
              </p>

              {selectedDispute.gitRepoUrl && (
                <div>
                  <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.25rem' }}>Git Repository Deliverables:</h4>
                  <a
                    href={selectedDispute.gitRepoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--primary-color)', fontSize: '0.9rem', wordBreak: 'break-all', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: 500 }}
                  >
                    {selectedDispute.gitRepoUrl} <ExternalLink size={14} />
                  </a>
                </div>
              )}
            </div>

            {selectedDispute.status === 'open' ? (
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
                {resolutionError && (
                  <div
                    role="alert"
                    style={{
                      backgroundColor: 'var(--color-danger-light)',
                      color: 'var(--color-danger)',
                      border: '1px solid var(--color-danger)',
                      padding: '0.85rem 1rem',
                      borderRadius: 'var(--border-radius-md)',
                      marginBottom: '1rem',
                      fontSize: '0.875rem'
                    }}
                  >
                    <strong>Validation Error:</strong> {resolutionError}
                  </div>
                )}
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    Resolution Notes (min 10 chars) *
                  </label>
                  <textarea
                    value={adminNotes}
                    onChange={(e) => {
                      setAdminNotes(e.target.value);
                      if (resolutionError) {
                        setResolutionError(null);
                      }
                    }}
                    placeholder="Enter audit observations and settlement decisions..."
                    style={{
                      width: '100%', minHeight: '100px', padding: '0.75rem',
                      border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)',
                      fontSize: '0.9rem', fontFamily: 'inherit', resize: 'vertical'
                    }}
                    required
                  />
                </div>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => handleResolve('resolved_released')}
                    className="btn btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                    disabled={actionLoading}
                  >
                    <Gavel size={16} /> Release to Freelancer
                  </button>
                  <button
                    onClick={() => handleResolve('resolved_refunded')}
                    className="btn btn-secondary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }}
                    disabled={actionLoading}
                  >
                    <XCircle size={16} /> Refund to Client
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', color: 'var(--color-success)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                  <CheckCircle2 size={18} /> Settle Resolution: Dispute Resolved ({selectedDispute.status})
                </div>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                  <strong>Notes:</strong> {selectedDispute.adminNotes}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Reported Disputes Table */}
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>Active Reported Disputes</h2>
        {loading ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading disputes database...</p>
        ) : disputes.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontStyle: 'italic' }}>
            No reported disputes found in the database.
          </p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Project Agreement</th>
                  <th>Filed By</th>
                  <th>Escrow Price</th>
                  <th>Dispute Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {disputes.map((d) => (
                  <tr key={d._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{d.order?.project?.title || 'Contract Agreement'}</div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ID: {d._id}</span>
                    </td>
                    <td>{d.raisedBy?.name} ({d.raisedBy?.role})</td>
                    <td>₹{(d.order?.amount || 0).toLocaleString()}</td>
                    <td>
                      <span className={`badge ${d.status === 'open' ? 'badge-danger' : 'badge-completed'}`} style={{ textTransform: 'uppercase' }}>
                        {d.status === 'open' ? 'Open' : d.status.replace('resolved_', '')}
                      </span>
                    </td>
                    <td>
                      <button 
                        onClick={() => { setSelectedDispute(d); setAdminNotes(d.adminNotes || ''); setResolutionError(null); }}
                        className="btn btn-primary btn-sm" 
                        style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                      >
                        Examine terms
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
