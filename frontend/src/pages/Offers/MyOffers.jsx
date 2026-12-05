import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import { ArrowRight, Trash2 } from 'lucide-react';

const MyOffers = () => {
  const { token } = useAuth();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Withdraw loaders
  const [withdrawLoadingId, setWithdrawLoadingId] = useState(null);

  const fetchOffers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/offers/my`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to retrieve your offers.');
      }
      setOffers(json.offers);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchOffers();
  }, [fetchOffers]);

  const handleWithdraw = async (offerId) => {
    if (!window.confirm('Are you sure you want to withdraw this proposal? This action is permanent.')) {
      return;
    }

    setError(null);
    setWithdrawLoadingId(offerId);
    try {
      const res = await fetch(`${BACKEND_URL}/api/offers/${offerId}/withdraw`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to withdraw offer.');
      }

      // Mark status as withdrawn in frontend state
      setOffers(offers.map(o => o._id === offerId ? { ...o, status: 'withdrawn' } : o));
    } catch (err) {
      setError(err.message);
    } finally {
      setWithdrawLoadingId(null);
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard-content">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">My Proposals & Bids</h1>
            <p className="page-subtitle">Track status details of submitted project proposals.</p>
          </div>
          <Link to="/freelancer/projects" className="btn btn-primary btn-sm">
            Browse Projects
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
            <p>Loading proposals...</p>
          </div>
        ) : offers.length === 0 ? (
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
            <h3>No Proposals Submitted Yet</h3>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '400px' }}>
              Find projects matching your skills and submit competitive proposals to start client collaborations.
            </p>
            <Link to="/freelancer/projects" className="btn btn-primary">Find Projects to Bid On</Link>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>My Proposed Bid</th>
                  <th>Delivery Days</th>
                  <th style={{ width: '35%' }}>Proposal Details</th>
                  <th>Status</th>
                  <th>Submitted Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {offers.map((offer) => {
                  const hasValidProject = Boolean(offer.project?._id);
                  return (
                  <tr key={offer._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{offer.project?.title || 'Project Unavailable'}</div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        {hasValidProject
                          ? `Category: ${offer.project?.category || 'N/A'}`
                          : 'This project was deleted or is no longer available.'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--primary-color)' }}>
                      ₹{Number(offer.proposedPrice).toLocaleString()}
                    </td>
                    <td>{offer.proposedDeliveryTime} Days</td>
                    <td>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)', WebkitLineClamp: 2, display: '-webkit-box', WebkitBoxOrient: 'vertical', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {offer.proposalMessage}
                      </p>
                    </td>
                    <td>
                      <span className={`badge ${
                        offer.status === 'accepted' ? 'badge-completed' :
                        offer.status === 'rejected' ? 'badge-danger' :
                        offer.status === 'withdrawn' ? 'badge-danger' : 'badge-active'
                      }`} style={{ textTransform: 'capitalize' }}>
                        {offer.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {new Date(offer.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        {hasValidProject ? (
                          <Link 
                            to={`/projects/${offer.project._id}`}
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '0.4rem', display: 'flex', alignItems: 'center' }}
                            title="View Project Details"
                          >
                            <ArrowRight size={16} />
                          </Link>
                        ) : (
                          <span
                            style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}
                            title="Project is no longer available"
                          >
                            Unavailable
                          </span>
                        )}
                        {offer.status === 'pending' && (
                          <button
                            onClick={() => handleWithdraw(offer._id)}
                            className="btn btn-danger btn-sm"
                            style={{ padding: '0.4rem', display: 'flex', alignItems: 'center' }}
                            title="Withdraw Proposal"
                            disabled={withdrawLoadingId === offer._id}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};

export default MyOffers;
