import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import { Eye, Edit, Trash2, Power, Star } from 'lucide-react';

const MyGigs = () => {
  const { token } = useAuth();
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal Confirmations
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [statusToggleLoadingId, setStatusToggleLoadingId] = useState(null);

  const fetchGigs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/gigs/my`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to retrieve gigs.');
      }
      setGigs(json.gigs);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchGigs();
  }, [fetchGigs]);

  const handleDelete = async (id) => {
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/gigs/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to delete gig.');
      }

      setGigs(gigs.filter(g => g._id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    setError(null);
    setStatusToggleLoadingId(id);
    const nextStatus = currentStatus === 'active' ? 'inactive' : 'active';
    try {
      const res = await fetch(`${BACKEND_URL}/api/gigs/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to update gig status.');
      }

      setGigs(gigs.map(g => (g._id === id ? { ...g, status: nextStatus } : g)));
    } catch (err) {
      setError(err.message);
    } finally {
      setStatusToggleLoadingId(null);
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard-content">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">My Service Gigs</h1>
            <p className="page-subtitle">Formulate and manage your marketplace services listings.</p>
          </div>
          <Link to="/freelancer/gigs/new" className="btn btn-primary btn-sm">
            Post Service Gig
          </Link>
        </div>

        {error && (
          <div style={{
            backgroundColor: 'var(--color-danger-light)',
            color: 'var(--color-danger)',
            border: '1px solid var(--color-danger)',
            padding: '1rem',
            borderRadius: 'var(--border-radius-md)',
            marginBottom: '1.5rem'
          }}>
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <p>Loading gigs...</p>
          </div>
        ) : gigs.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '4rem 2rem',
            backgroundColor: 'var(--bg-primary)',
            border: '1px dashed var(--border-color)',
            borderRadius: 'var(--border-radius-lg)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <h3>No Service Gigs Created Yet</h3>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '400px' }}>
              List your specialized development, design, or writing packages so clients can discover and order them.
            </p>
            <Link to="/freelancer/gigs/new" className="btn btn-primary">Create Your First Gig</Link>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Gig Title</th>
                  <th>Category</th>
                  <th>Starting Price</th>
                  <th>Delivery time</th>
                  <th>Status</th>
                  <th>Rating</th>
                  <th>Created Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {gigs.map((gig) => (
                  <tr key={gig._id}>
                    <td style={{ fontWeight: 600 }}>{gig.title}</td>
                    <td>{gig.category}</td>
                    <td style={{ fontWeight: 600, color: 'var(--primary-color)' }}>
                      ₹{Number(gig.price).toLocaleString()}
                    </td>
                    <td>{gig.deliveryTime} Days</td>
                    <td>
                      <span className={`badge ${gig.status === 'active' ? 'badge-completed' : 'badge-danger'}`}>
                        {gig.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                        <Star size={14} color="#f59e0b" fill="#f59e0b" />
                        <span>{gig.rating.toFixed(1)} <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>({gig.reviewCount})</span></span>
                      </div>
                    </td>
                    <td style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      {new Date(gig.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <Link 
                          to={`/gigs/${gig._id}`} 
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.4rem', display: 'flex', alignItems: 'center' }}
                          title="View Details"
                        >
                          <Eye size={16} />
                        </Link>
                        <Link 
                          to={`/freelancer/gigs/${gig._id}/edit`} 
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.4rem', display: 'flex', alignItems: 'center' }}
                          title="Edit terms"
                        >
                          <Edit size={16} />
                        </Link>
                        <button
                          onClick={() => handleToggleStatus(gig._id, gig.status)}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.4rem', display: 'flex', alignItems: 'center', color: gig.status === 'active' ? 'var(--color-warning)' : 'var(--color-success)' }}
                          title={gig.status === 'active' ? 'Deactivate Gig' : 'Activate Gig'}
                          disabled={statusToggleLoadingId === gig._id}
                        >
                          <Power size={16} />
                        </button>
                        <button 
                          onClick={() => setConfirmDeleteId(gig._id)} 
                          className="btn btn-danger btn-sm"
                          style={{ padding: '0.4rem', display: 'flex', alignItems: 'center' }}
                          title="Delete Gig"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Custom Confirmation Modal */}
        {confirmDeleteId && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(15, 23, 42, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}>
            <div className="card" style={{ width: '100%', maxWidth: '400px', padding: '1.5rem', background: '#fff' }}>
              <h3 style={{ marginBottom: '0.5rem', fontWeight: 700 }}>Delete Gig Listing</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                Are you sure you want to delete this service listing? This action is permanent and cannot be undone.
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button className="btn btn-secondary" onClick={() => setConfirmDeleteId(null)}>Cancel</button>
                <button className="btn btn-danger" onClick={() => handleDelete(confirmDeleteId)}>Delete</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default MyGigs;
