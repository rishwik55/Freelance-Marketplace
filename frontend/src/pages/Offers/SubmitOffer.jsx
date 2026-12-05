import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { ArrowLeft, Send } from 'lucide-react';

const SubmitOffer = () => {
  const { projectId } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();

  // Project state
  const [project, setProject] = useState(null);
  const [projectLoading, setProjectLoading] = useState(true);

  // Form states
  const [proposedPrice, setProposedPrice] = useState('');
  const [proposedDeliveryTime, setProposedDeliveryTime] = useState('');
  const [proposalMessage, setProposalMessage] = useState('');

  // UI States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchProjectDetails = async () => {
      setProjectLoading(true);
      setError(null);
      try {
        const res = await fetch(`${BACKEND_URL}/api/projects/${projectId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.message || 'Failed to retrieve project details.');
        }

        // Validate project is open and freelancer is not the owner
        if (json.project.status !== 'open') {
          throw new Error('This project is no longer open for offers.');
        }

        const ownerId = json.project.client._id || json.project.client;
        if (ownerId.toString() === user?._id.toString()) {
          throw new Error('Forbidden: You cannot submit an offer on your own project.');
        }

        setProject(json.project);
        
        // Suggest defaults matching the project budget
        setProposedPrice(json.project.budget);
      } catch (err) {
        setError(err.message);
      } finally {
        setProjectLoading(false);
      }
    };

    fetchProjectDetails();
  }, [projectId, token, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!proposedPrice || !proposedDeliveryTime || !proposalMessage) {
      setError('Please fill in all fields.');
      return;
    }

    if (Number(proposedPrice) <= 0) {
      setError('Proposed price must be greater than zero.');
      return;
    }

    if (Number(proposedDeliveryTime) <= 0) {
      setError('Proposed delivery time must be at least 1 day.');
      return;
    }

    if (proposalMessage.trim().length < 10) {
      setError('Proposal message must be at least 10 characters.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/offers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          projectId,
          proposedPrice: Number(proposedPrice),
          proposedDeliveryTime: Number(proposedDeliveryTime),
          proposalMessage: proposalMessage.trim()
        })
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to submit offer.');
      }

      setSuccess(true);
      setTimeout(() => {
        navigate('/freelancer/offers');
      }, 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (projectLoading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '4rem' }}>
        <p>Loading project details for your offer...</p>
      </div>
    );
  }

  if (error && !project) {
    return (
      <div className="container">
        <Link to="/freelancer/projects" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', fontWeight: 500 }}>
          <ArrowLeft size={16} /> Back to Listings
        </Link>
        <div style={{
          backgroundColor: 'var(--color-danger-light)',
          color: 'var(--color-danger)',
          border: '1px solid var(--color-danger)',
          padding: '1.5rem',
          borderRadius: 'var(--border-radius-md)'
        }}>
          <h3 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Failed to Load Project</h3>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '650px' }}>
      <Link to={`/projects/${projectId}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', fontWeight: 500 }}>
        <ArrowLeft size={16} /> Back to Project Details
      </Link>

      <div className="card" style={{ padding: '2rem' }}>
        <span className="badge badge-active" style={{ marginBottom: '0.5rem' }}>Submit Proposal</span>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>{project.title}</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          Stated Project Budget: <strong style={{ color: 'var(--primary-color)' }}>₹{Number(project.budget).toLocaleString()}</strong>
        </p>

        {success && (
          <div style={{
            backgroundColor: 'var(--color-success-light)',
            color: 'var(--color-success)',
            border: '1px solid var(--color-success)',
            padding: '1rem',
            borderRadius: 'var(--border-radius-md)',
            marginBottom: '1.5rem',
            fontWeight: 600
          }}>
            Success! Your offer has been submitted to the client. Redirecting...
          </div>
        )}

        {error && (
          <div style={{
            backgroundColor: 'var(--color-danger-light)',
            color: 'var(--color-danger)',
            border: '1px solid var(--color-danger)',
            padding: '1rem',
            borderRadius: 'var(--border-radius-md)',
            marginBottom: '1.5rem',
            fontWeight: 500
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Your Bid Price (INR - ₹)</label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', fontWeight: 600, color: 'var(--text-secondary)' }}>₹</span>
                <input 
                  type="number" 
                  className="form-control" 
                  style={{ paddingLeft: '2rem' }}
                  placeholder="e.g. 8000"
                  value={proposedPrice}
                  onChange={(e) => setProposedPrice(e.target.value)}
                  required
                />
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Original Budget: ₹{Number(project.budget).toLocaleString()}</span>
            </div>

            <div className="form-group">
              <label className="form-label">Proposed Delivery (Days)</label>
              <input 
                type="number" 
                className="form-control" 
                placeholder="e.g. 7"
                value={proposedDeliveryTime}
                onChange={(e) => setProposedDeliveryTime(e.target.value)}
                required
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Delivery time should be realistic.</span>
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label className="form-label">Cover Letter / Proposal Message</label>
            <textarea 
              className="form-control" 
              rows="6"
              placeholder="Describe your experience, technical approach, and why you are the best fit for this project..."
              value={proposalMessage}
              onChange={(e) => setProposalMessage(e.target.value)}
              required
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Minimum length: 10 characters.</span>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <Link to={`/projects/${projectId}`} className="btn btn-secondary" style={{ flexGrow: 1 }}>Cancel</Link>
            <button type="submit" className="btn btn-primary" style={{ flexGrow: 2, display: 'inline-flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }} disabled={loading}>
              <Send size={16} /> {loading ? 'Submitting...' : 'Submit Proposal Offer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SubmitOffer;
