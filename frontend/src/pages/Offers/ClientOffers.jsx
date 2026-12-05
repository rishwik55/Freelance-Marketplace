import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import { Check, X, User, ArrowLeft, Mail } from 'lucide-react';

const ClientOffers = () => {
  const { projectId } = useParams();
  const { token } = useAuth();
  const [project, setProject] = useState(null);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Status transitions loaders
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch Project to verify title and status
      const projectRes = await fetch(`${BACKEND_URL}/api/projects/${projectId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const projectJson = await projectRes.json();
      if (!projectRes.ok) {
        throw new Error(projectJson.message || 'Failed to fetch project details.');
      }
      setProject(projectJson.project);

      // 2. Fetch Offers
      const offersRes = await fetch(`${BACKEND_URL}/api/offers/project/${projectId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const offersJson = await offersRes.json();
      if (!offersRes.ok) {
        throw new Error(offersJson.message || 'Failed to retrieve project offers.');
      }
      setOffers(offersJson.offers);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [projectId, token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAccept = async (offerId) => {
    setError(null);
    setSuccessMessage(null);
    setActionLoadingId(offerId);
    try {
      const res = await fetch(`${BACKEND_URL}/api/offers/${offerId}/accept`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to accept offer.');
      }

      setSuccessMessage('Offer accepted successfully! All other pending proposals are rejected, and the project is now closed.');
      
      // Refresh offers and project state
      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReject = async (offerId) => {
    setError(null);
    setSuccessMessage(null);
    setActionLoadingId(offerId);
    try {
      const res = await fetch(`${BACKEND_URL}/api/offers/${offerId}/reject`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to reject offer.');
      }

      // Mark status in frontend
      setOffers(offers.map(o => o._id === offerId ? { ...o, status: 'rejected' } : o));
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard-content">
        <div className="page-header" style={{ marginBottom: '1.5rem' }}>
          <Link to="/client/projects" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1rem', fontWeight: 500, fontSize: '0.9rem' }}>
            <ArrowLeft size={16} /> Back to My Projects
          </Link>
          <h1 className="page-title">Received Project Proposals</h1>
          {project && (
            <p className="page-subtitle">
              Review and select freelancers for project: <strong>{project.title}</strong>
              <span className={`badge ${project.status === 'open' ? 'badge-completed' : 'badge-danger'}`} style={{ marginLeft: '0.75rem', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                {project.status === 'open' ? 'Open for Offers' : 'Closed'}
              </span>
            </p>
          )}
        </div>

        {successMessage && (
          <div style={{
            backgroundColor: 'var(--color-success-light)',
            color: 'var(--color-success)',
            border: '1px solid var(--color-success)',
            padding: '1rem',
            borderRadius: 'var(--border-radius-md)',
            marginBottom: '1.5rem',
            fontWeight: 600,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}>
            <span>{successMessage}</span>
            <Link to="/client/agreements" className="btn btn-primary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
              View Agreement
            </Link>
          </div>
        )}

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
            <p>Loading project offers...</p>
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
            <h3>No Offers Received Yet</h3>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '400px' }}>
              Your project is active in the marketplace. Proposals submitted by interested freelancers will appear here.
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Freelancer</th>
                  <th>Proposed Budget</th>
                  <th>Delivery Days</th>
                  <th style={{ width: '40%' }}>Proposal Cover Letter</th>
                  <th>Status</th>
                  <th>Submitted Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {offers.map((offer) => (
                  <tr key={offer._id} style={{ verticalAlign: 'top' }}>
                    <td>
                      <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <User size={14} color="var(--text-secondary)" />
                        {offer.freelancer?.name || 'Freelancer'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.2rem', marginTop: '0.1rem' }}>
                        <Mail size={12} />
                        {offer.freelancer?.email || 'N/A'}
                      </div>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--primary-color)' }}>
                      ₹{Number(offer.proposedPrice).toLocaleString()}
                    </td>
                    <td>{offer.proposedDeliveryTime} Days</td>
                    <td>
                      <p style={{ 
                        margin: 0, 
                        whiteSpace: 'pre-wrap', 
                        fontSize: '0.9rem', 
                        color: 'var(--text-secondary)',
                        lineHeight: 1.4
                      }}>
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
                      {offer.status === 'pending' && project?.status === 'open' ? (
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button 
                            onClick={() => handleAccept(offer._id)}
                            className="btn btn-primary btn-sm"
                            style={{ padding: '0.35rem 0.6rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                            title="Accept Proposal"
                            disabled={actionLoadingId !== null}
                          >
                            <Check size={14} /> Accept
                          </button>
                          <button 
                            onClick={() => handleReject(offer._id)}
                            className="btn btn-danger btn-sm"
                            style={{ padding: '0.35rem 0.6rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                            title="Reject Proposal"
                            disabled={actionLoadingId !== null}
                          >
                            <X size={14} /> Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                          {offer.status === 'pending' ? 'Locked (Closed)' : 'Handled'}
                        </span>
                      )}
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

export default ClientOffers;
