import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { ArrowLeft, DollarSign, Clock, User, Briefcase, FileText, ShoppingBag } from 'lucide-react';

const AgreementDetails = () => {
  const { id } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [agreement, setAgreement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderActionError, setOrderActionError] = useState(null);
  const [existingOrder, setExistingOrder] = useState(null);
  const [orderLookupLoading, setOrderLookupLoading] = useState(true);
  const [orderLookupError, setOrderLookupError] = useState(null);

  const checkExistingOrder = useCallback(async () => {
    if (!token || !id) {
      setOrderLookupLoading(false);
      return;
    }

    if (user?.role === 'admin') {
      setExistingOrder(null);
      setOrderLookupError(null);
      setOrderLookupLoading(false);
      return;
    }

    setOrderLookupLoading(true);
    setOrderLookupError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders/my`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to verify existing order status.');
      }
      const matchedOrder = (json.orders || []).find(
        (orderItem) => String(orderItem.agreement?._id || orderItem.agreement) === String(id)
      );
      setExistingOrder(matchedOrder || null);
    } catch (err) {
      setExistingOrder(null);
      setOrderLookupError(err.message || 'Unable to verify whether an order already exists.');
    } finally {
      setOrderLookupLoading(false);
    }
  }, [id, token, user?.role]);

  const handleCreateOrder = async () => {
    if (existingOrder || orderLookupLoading || orderLookupError) {
      return;
    }
    setOrderLoading(true);
    setOrderActionError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ agreementId: agreement._id })
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 409 && json.order && json.order._id) {
          setExistingOrder(json.order);
          navigate(`/orders/${json.order._id}`);
          return;
        }
        throw new Error(json.message || 'Failed to create order.');
      }
      setExistingOrder(json.order);
      navigate(`/orders/${json.order._id}`);
    } catch (err) {
      setOrderActionError(err.message);
    } finally {
      setOrderLoading(false);
    }
  };

  useEffect(() => {
    const fetchAgreement = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${BACKEND_URL}/api/agreements/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to retrieve agreement.');
        setAgreement(json.agreement);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAgreement();
  }, [id, token]);

  useEffect(() => {
    checkExistingOrder();
  }, [checkExistingOrder]);

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '4rem' }}>
        <p>Loading agreement details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <Link to={user?.role === 'client' ? '/client/agreements' : '/freelancer/agreements'} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', fontWeight: 500 }}>
          <ArrowLeft size={16} /> Back to Agreements
        </Link>
        <div style={{
          backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger)',
          border: '1px solid var(--color-danger)', padding: '1.5rem',
          borderRadius: 'var(--border-radius-md)'
        }}>
          <h3>Error</h3>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  const statusBadgeClass = agreement.status === 'active' ? 'badge-completed' :
    agreement.status === 'completed' ? 'badge-completed' : 'badge-danger';

  return (
    <div className="container" style={{ maxWidth: '800px' }}>
      <Link to={user?.role === 'client' ? '/client/agreements' : '/freelancer/agreements'} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', fontWeight: 500 }}>
        <ArrowLeft size={16} /> Back to Agreements
      </Link>

      <div className="card" style={{ padding: '2.5rem' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span className="badge badge-active" style={{ marginBottom: '0.5rem' }}>Project Agreement</span>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>{agreement.title}</h1>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Category: {agreement.category}
            </span>
          </div>
          <span className={`badge ${statusBadgeClass}`} style={{ textTransform: 'uppercase', padding: '0.4rem 1rem', fontSize: '0.8rem' }}>
            {agreement.status}
          </span>
        </div>

        {/* Key Terms Grid */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem',
          backgroundColor: 'var(--bg-secondary)', borderRadius: 'var(--border-radius-md)',
          padding: '1.25rem', border: '1px solid var(--border-color)', marginBottom: '2rem'
        }} className="terms-grid">
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Agreed Price</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 700, fontSize: '1.15rem', color: 'var(--primary-color)' }}>
              <DollarSign size={16} />
              ₹{Number(agreement.agreedPrice).toLocaleString()}
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Delivery Time</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600 }}>
              <Clock size={16} color="var(--text-secondary)" />
              {agreement.agreedDeliveryTime} Days
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Client</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600 }}>
              <Briefcase size={16} color="var(--text-secondary)" />
              {agreement.client?.name || 'Client'}
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '0.25rem' }}>Freelancer</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600 }}>
              <User size={16} color="var(--text-secondary)" />
              {agreement.freelancer?.name || 'Freelancer'}
            </div>
          </div>
        </div>

        {/* Original Budget Comparison */}
        {agreement.project && (
          <div style={{
            backgroundColor: '#fffbeb', color: '#b45309', border: '1px solid #fde68a',
            padding: '0.75rem 1rem', borderRadius: 'var(--border-radius-md)',
            fontSize: '0.85rem', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem'
          }}>
            <FileText size={16} />
            <span>
              <strong>Original Project Budget:</strong> ₹{Number(agreement.project.budget).toLocaleString()} — 
              <strong> Agreed Price:</strong> ₹{Number(agreement.agreedPrice).toLocaleString()}
            </span>
          </div>
        )}

        {/* Scope Description */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem' }}>Project Scope</h3>
          <p style={{ whiteSpace: 'pre-line', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6 }}>
            {agreement.description}
          </p>
        </div>

        {/* Requirements */}
        {agreement.requirements && agreement.requirements.length > 0 && (
          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem' }}>Requirements</h3>
            <ul style={{ paddingLeft: '1.25rem', color: 'var(--text-secondary)' }}>
              {agreement.requirements.map((req, idx) => (
                <li key={idx} style={{ marginBottom: '0.4rem', fontSize: '0.95rem' }}>{req}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Skills */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem' }}>Required Skills</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {agreement.requiredSkills && agreement.requiredSkills.map((skill, idx) => (
              <span key={idx} className="badge badge-active" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                {skill}
              </span>
            ))}
            {(!agreement.requiredSkills || agreement.requiredSkills.length === 0) && (
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>No skills listed.</span>
            )}
          </div>
        </div>

        {/* Actions panel for existing order or Client order creation */}
        {(existingOrder || (user && user.role === 'client' && agreement.status === 'active')) && (
          <div style={{
            marginTop: '2rem',
            borderTop: '1px solid var(--border-color)',
            paddingTop: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem'
          }}>
            {orderActionError && (
              <div style={{
                backgroundColor: 'var(--color-danger-light)',
                color: 'var(--color-danger)',
                border: '1px solid var(--color-danger)',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--border-radius-md)',
                fontSize: '0.875rem'
              }}>
                {orderActionError}
              </div>
            )}

            {existingOrder ? (
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--border-radius-md)',
                padding: '1rem 1.25rem'
              }}>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.95rem' }}>
                    Order Already Exists
                  </strong>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Current Status: <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{existingOrder.status?.replace('_', ' ')}</span>
                  </span>
                </div>
                <Link
                  to={`/orders/${existingOrder._id}`}
                  className="btn btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <ShoppingBag size={16} />
                  Open Order
                </Link>
              </div>
            ) : orderLookupLoading ? (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  Checking existing order status...
                </span>
              </div>
            ) : orderLookupError ? (
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '1rem',
                backgroundColor: 'var(--color-danger-light)',
                color: 'var(--color-danger)',
                border: '1px solid var(--color-danger)',
                borderRadius: 'var(--border-radius-md)',
                padding: '0.85rem 1rem',
                fontSize: '0.875rem'
              }}>
                <span>{orderLookupError}</span>
                <button
                  type="button"
                  onClick={checkExistingOrder}
                  className="btn btn-secondary btn-sm"
                >
                  Retry
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                <button 
                  onClick={handleCreateOrder} 
                  className="btn btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                  disabled={orderLoading}
                >
                  <ShoppingBag size={16} />
                  {orderLoading ? 'Formulating Order...' : 'Create Order'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Metadata */}
        <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '2rem', paddingTop: '1rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          Agreement created on {new Date(agreement.createdAt).toLocaleString()}
        </div>
      </div>

      <style>{`
        @media (max-width: 700px) {
          .terms-grid {
            grid-template-columns: 1fr 1fr !important;
          }
        }
        @media (max-width: 450px) {
          .terms-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default AgreementDetails;
