import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { ArrowLeft, Clock, DollarSign, User, ShieldAlert, CheckCircle2, Play, Wallet, Lock, AlertTriangle, ExternalLink, Star } from 'lucide-react';
import ChatWindow from '../../components/Chat/ChatWindow';

const OrderDetails = () => {
  const { id } = useParams();
  const { token, user } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fetchOrderDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${BACKEND_URL}/api/orders/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.message || 'Failed to retrieve order details.');
        }
        setOrder(json.order);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrderDetails();
  }, [id, token]);

  // Fetch payment status for this order
  const [payment, setPayment] = useState(null);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [fundLoading, setFundLoading] = useState(false);

  const fetchPayment = async () => {
    if (!id || !token) return;
    setPaymentLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/payments/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to fetch payment details.');
      }
      setPayment(json.payment || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleFundPayment = async () => {
    setFundLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/payments/${id}/fund`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to fund payment.');
      }
      setPayment(json.payment);
    } catch (err) {
      setError(err.message);
    } finally {
      setFundLoading(false);
    }
  };

  // Work Submission States
  const [submission, setSubmission] = useState(null);
  const [submissionMessage, setSubmissionMessage] = useState('');
  const [filesInput, setFilesInput] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);

  const fetchWorkSubmission = async () => {
    if (!id || !token) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders/${id}/submission`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to retrieve work submission.');
      }
      setSubmission(json.submission || null);
    } catch (err) {
      console.error('Error fetching work submission:', err);
      setError(err.message);
    }
  };

  // Change Requests and Dispute Management States
  const [changeRequests, setChangeRequests] = useState([]);
  const [dispute, setDispute] = useState(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [gitRepoUrl, setGitRepoUrl] = useState('');
  const [showDisputeConfirm, setShowDisputeConfirm] = useState(false);
  const [proposeAmount, setProposeAmount] = useState('');
  const [proposeDeliveryTime, setProposeDeliveryTime] = useState('');
  const [proposeDesc, setProposeDesc] = useState('');
  const [proposeReason, setProposeReason] = useState('');
  const [changeLoading, setChangeLoading] = useState(false);
  const [disputeLoading, setDisputeLoading] = useState(false);

  const fetchChangesAndDispute = async (orderStatus) => {
    if (!id || !token) return;
    try {
      // Fetch changes
      const changesRes = await fetch(`${BACKEND_URL}/api/changes/order/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const changesJson = await changesRes.json();
      if (!changesRes.ok) {
        throw new Error(changesJson.message || 'Failed to fetch change requests.');
      }
      setChangeRequests(changesJson.changeRequests || []);

      // Only query dispute endpoint in statuses where a dispute can exist
      if (['disputed', 'completed', 'cancelled'].includes(orderStatus)) {
        const disputeRes = await fetch(`${BACKEND_URL}/api/disputes/order/${id}?optional=true`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const disputeJson = await disputeRes.json();
        if (!disputeRes.ok) {
          throw new Error(disputeJson.message || 'Failed to fetch dispute details.');
        }
        setDispute(disputeJson.dispute || null);
      } else {
        setDispute(null);
      }
    } catch (err) {
      console.error('Error fetching changes/dispute:', err);
      setError(err.message);
    }
  };

  // Order Reviews and Ratings States
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState(null);
  const [reviewSuccess, setReviewSuccess] = useState(null);

  const fetchOrderReviews = useCallback(async () => {
    if (!id || !token) return;
    setReviewsLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/reviews/order/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const json = await res.json();
        setReviews(json.reviews || []);
        setHasReviewed(json.hasReviewed || false);
      }
    } catch (err) {
      console.error('Error fetching order reviews:', err);
    } finally {
      setReviewsLoading(false);
    }
  }, [id, token]);

  // Load order-linked resources once per loaded order ID (avoiding duplicate re-fetches on local order mutations)
  const loadedOrderId = order?._id;
  const loadedOrderStatus = order?.status;

  useEffect(() => {
    if (!loadedOrderId) return;
    fetchPayment();
    if (loadedOrderStatus !== 'pending') {
      fetchWorkSubmission();
    } else {
      setSubmission(null);
    }
    fetchChangesAndDispute(loadedOrderStatus);
  }, [loadedOrderId, token]);

  useEffect(() => {
    if (loadedOrderId && loadedOrderStatus === 'completed') {
      fetchOrderReviews();
    }
  }, [loadedOrderId, loadedOrderStatus, fetchOrderReviews]);

  const handleProposeChange = async (e) => {
    e.preventDefault();
    if (!proposeDesc || proposeDesc.trim().length < 5) {
      setError('Description must be at least 5 characters long.');
      return;
    }
    if (!proposeReason || proposeReason.trim().length < 5) {
      setError('Reason must be at least 5 characters long.');
      return;
    }
    if (!proposeAmount || Number(proposeAmount) <= 0) {
      setError('Proposed amount must be a positive number.');
      return;
    }
    if (!proposeDeliveryTime || Number(proposeDeliveryTime) <= 0) {
      setError('Proposed delivery time must be at least 1 day.');
      return;
    }

    setChangeLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/changes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          orderId: id,
          description: proposeDesc.trim(),
          reason: proposeReason.trim(),
          proposedAmount: Number(proposeAmount),
          proposedDeliveryTime: Number(proposeDeliveryTime)
        })
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to submit change request.');
      }
      setChangeRequests([json.changeRequest, ...changeRequests]);
      setProposeDesc('');
      setProposeReason('');
      setProposeAmount('');
      setProposeDeliveryTime('');
    } catch (err) {
      setError(err.message);
    } finally {
      setChangeLoading(false);
    }
  };

  const handleRespondChange = async (changeId, status) => {
    setChangeLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/changes/${changeId}/respond`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to respond to change request.');
      }
      setOrder(json.order);
      // Update list
      setChangeRequests(changeRequests.map(r => r._id === changeId ? json.changeRequest : r));
      // Refresh payment state if accepted to sync the amount
      if (status === 'accepted') {
        const payRes = await fetch(`${BACKEND_URL}/api/payments/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (payRes.ok) {
          const payJson = await payRes.json();
          setPayment(payJson.payment);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setChangeLoading(false);
    }
  };

  const handleInitiateDispute = (e) => {
    e.preventDefault();
    if (!disputeReason || disputeReason.trim().length < 10) {
      setError('Dispute reason must be at least 10 characters long.');
      return;
    }
    const urlPattern = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
    if (!gitRepoUrl || !urlPattern.test(gitRepoUrl.trim())) {
      setError('A valid HTTP or HTTPS Git repository URL is required.');
      return;
    }
    setError(null);
    setShowDisputeConfirm(true);
  };

  const handleConfirmDispute = async () => {
    setDisputeLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/disputes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          orderId: id,
          reason: disputeReason.trim(),
          gitRepoUrl: gitRepoUrl.trim()
        })
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to file dispute.');
      }
      setDispute(json.dispute);
      setOrder(json.order);
      setDisputeReason('');
      setGitRepoUrl('');
      setShowDisputeConfirm(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setDisputeLoading(false);
    }
  };

  const handleSubmitWork = async (e) => {
    e.preventDefault();
    if (!submissionMessage || submissionMessage.trim().length < 10) {
      setError('Submission message must be at least 10 characters long.');
      return;
    }

    setSubmitLoading(true);
    setError(null);
    try {
      // Split filesInput by comma or newline and trim whitespace
      const files = filesInput
        .split(/[,\n]/)
        .map(f => f.trim())
        .filter(f => f.length > 0);

      const res = await fetch(`${BACKEND_URL}/api/orders/${id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ submissionMessage: submissionMessage.trim(), files })
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to submit work.');
      }
      setOrder(json.order);
      setSubmission(json.submission);
      setSubmissionMessage('');
      setFilesInput('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleApproveWork = async () => {
    setReviewLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders/${id}/approve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reviewMessage: reviewMessage.trim() })
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to approve work.');
      }
      setOrder(json.order);
      setSubmission(json.submission);
      setPayment(json.payment);
      setReviewMessage('');
    } catch (err) {
      setError(err.message);
    } finally {
      setReviewLoading(false);
    }
  };

  const handleRequestRevision = async () => {
    if (!reviewMessage || reviewMessage.trim().length < 10) {
      setError('Revision feedback is required and must be at least 10 characters long.');
      return;
    }

    setReviewLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders/${id}/request-revision`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reviewMessage: reviewMessage.trim() })
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to request revision.');
      }
      setOrder(json.order);
      setSubmission(json.submission);
      setReviewMessage('');
    } catch (err) {
      setError(err.message);
    } finally {
      setReviewLoading(false);
    }
  };

  const handleStartWork = async () => {
    setError(null);
    setActionLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/api/orders/${id}/start`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to start order.');
      }
      setOrder({ ...order, status: 'in_progress' });
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitReview = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!reviewRating || reviewRating < 1 || reviewRating > 5) {
      setReviewError('Please select a rating between 1 and 5 stars.');
      return;
    }
    if (!reviewComment || reviewComment.trim().length < 5) {
      setReviewError('Feedback comment is required and must be at least 5 characters long.');
      return;
    }
    if (reviewComment.trim().length > 1000) {
      setReviewError('Feedback comment cannot exceed 1000 characters.');
      return;
    }

    setReviewSubmitting(true);
    setReviewError(null);
    setReviewSuccess(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          orderId: id,
          rating: Number(reviewRating),
          comment: reviewComment.trim()
        })
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to submit review.');
      }
      setReviewSuccess('Thank you! Your feedback has been submitted successfully.');
      setReviewComment('');
      setHasReviewed(true);
      await fetchOrderReviews();
    } catch (err) {
      setReviewError(err.message || 'Failed to submit feedback.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const isAdmin = user?.role === 'admin';
  const backRoute = isAdmin
    ? '/admin/dashboard'
    : user?.role === 'client'
      ? '/client/orders'
      : '/freelancer/orders';
  const backLabel = isAdmin ? 'Back to Admin Dashboard' : 'Back to Orders';

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '4rem' }}>
        <p>Loading order details...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container">
        <Link to={backRoute} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', fontWeight: 500 }}>
          <ArrowLeft size={16} /> {backLabel}
        </Link>
        <div style={{
          backgroundColor: 'var(--color-danger-light)',
          color: 'var(--color-danger)',
          border: '1px solid var(--color-danger)',
          padding: '1.5rem',
          borderRadius: 'var(--border-radius-md)'
        }}>
          <h3 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Failed to Load Order</h3>
          <p>{error || 'Order listing could not be found.'}</p>
        </div>
      </div>
    );
  }

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'pending': return 'badge-active';
      case 'in_progress': return 'badge-pending';
      case 'submitted': return 'badge-completed';
      case 'completed': return 'badge-completed';
      case 'cancelled': return 'badge-danger';
      case 'disputed': return 'badge-danger';
      default: return 'badge-active';
    }
  };

  const getStatusLabel = (status) => {
    if (status === 'in_progress') return 'In Progress';
    if (status === 'disputed') return 'Disputed';
    return status;
  };

  return (
    <div className="container" style={{ maxWidth: '800px' }}>
      <Link to={backRoute} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', fontWeight: 500 }}>
        <ArrowLeft size={16} /> {backLabel}
      </Link>

      {error && (
        <div style={{
          backgroundColor: 'var(--color-danger-light)',
          color: 'var(--color-danger)',
          border: '1px solid var(--color-danger)',
          padding: '0.75rem 1rem',
          borderRadius: 'var(--border-radius-md)',
          marginBottom: '1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={18} />
            <span>{error}</span>
          </div>
          <button
            onClick={() => setError(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontWeight: 'bold', fontSize: '1.25rem', lineHeight: 1 }}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      <div className="card" style={{ padding: '2.5rem' }}>
        {/* Header section */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <span className="badge badge-active" style={{ marginBottom: '0.5rem' }}>Service Order Contract</span>
            <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--secondary-color)', lineHeight: 1.2 }}>
              {order.project?.title || 'Active Milestone Agreement'}
            </h1>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Project Category: {order.project?.category}
            </span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', fontWeight: 600 }}>Agreed Amount</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--primary-color)' }}>
              ₹{Number(order.amount).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Milestone terms overview */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '1rem',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: 'var(--border-radius-md)',
          padding: '1.25rem',
          border: '1px solid var(--border-color)',
          marginBottom: '2rem'
        }} className="grid-responsive-layout">
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Timeline Stated</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', fontWeight: 600 }}>
              <Clock size={16} color="var(--primary-color)" />
              <span>{order.deliveryTime} Days</span>
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Order Status</span>
            <div style={{ marginTop: '0.25rem' }}>
              <span className={`badge ${getStatusBadgeClass(order.status)}`} style={{ textTransform: 'uppercase', padding: '0.3rem 0.75rem' }}>
                {getStatusLabel(order.status)}
              </span>
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Contract Date</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', fontWeight: 600 }}>
              <CheckCircle2 size={16} color="var(--text-secondary)" />
              <span>{new Date(order.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {/* Client & Freelancer Information */}
        <div className="grid grid-2" style={{ gap: '1.5rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
          <div>
            <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Client Organizer</h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={16} color="var(--text-secondary)" />
              <div>
                <strong style={{ display: 'block', fontSize: '0.95rem' }}>{order.client?.name}</strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{order.client?.email}</span>
              </div>
            </div>
          </div>
          <div>
            <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Assigned Freelancer</h4>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={16} color="var(--text-secondary)" />
              <div>
                <strong style={{ display: 'block', fontSize: '0.95rem' }}>{order.freelancer?.name}</strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{order.freelancer?.email}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Order Terms / Agreement Details Description */}
        {order.agreement && (
          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>Agreed Scope details</h3>
            <p style={{ whiteSpace: 'pre-line', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6 }}>
              {order.agreement.description}
            </p>
          </div>
        )}

        {/* Dynamic Action Panel */}
        <div style={{ marginTop: '2rem' }}>
          {/* Pending — Freelancer: Start Work */}
          {order.status === 'pending' && user?.role === 'freelancer' && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                onClick={handleStartWork}
                className="btn btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                disabled={actionLoading}
              >
                <Play size={16} /> {actionLoading ? 'Initializing Work...' : 'Start Work'}
              </button>
            </div>
          )}

          {/* Pending — Client: Waiting message */}
          {order.status === 'pending' && user?.role === 'client' && (
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontStyle: 'italic', textAlign: 'right' }}>
              Awaiting Freelancer to start work.
            </div>
          )}

          {/* In Progress — Freelancer: Submit Work Form */}
          {order.status === 'in_progress' && user?.role === 'freelancer' && (
            <div style={{
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--border-radius-md)',
              overflow: 'hidden'
            }}>
              <div style={{
                backgroundColor: 'var(--bg-secondary)',
                padding: '1rem 1.25rem',
                borderBottom: '1px solid var(--border-color)',
                fontWeight: 700,
                fontSize: '0.95rem'
              }}>
                Submit Your Work
              </div>
              <form onSubmit={handleSubmitWork} style={{ padding: '1.25rem' }}>
                {submission && submission.status === 'revision_requested' && (
                  <div style={{
                    backgroundColor: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca',
                    padding: '0.75rem 1rem', borderRadius: 'var(--border-radius-md)',
                    fontSize: '0.85rem', marginBottom: '1rem'
                  }}>
                    <strong>Revision Requested:</strong> {submission.reviewMessage}
                  </div>
                )}
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    Submission Message *
                  </label>
                  <textarea
                    value={submissionMessage}
                    onChange={(e) => setSubmissionMessage(e.target.value)}
                    placeholder="Describe the work completed, deliverables, and any relevant notes..."
                    style={{
                      width: '100%', minHeight: '100px', padding: '0.75rem',
                      border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)',
                      fontSize: '0.9rem', fontFamily: 'inherit', resize: 'vertical'
                    }}
                    required
                  />
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    File Links / References (optional, one per line)
                  </label>
                  <textarea
                    value={filesInput}
                    onChange={(e) => setFilesInput(e.target.value)}
                    placeholder="https://github.com/repo&#10;https://drive.google.com/file/..."
                    style={{
                      width: '100%', minHeight: '60px', padding: '0.75rem',
                      border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)',
                      fontSize: '0.9rem', fontFamily: 'inherit', resize: 'vertical'
                    }}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                  disabled={submitLoading}
                >
                  <CheckCircle2 size={16} /> {submitLoading ? 'Submitting...' : 'Submit Work'}
                </button>
              </form>
            </div>
          )}

          {/* In Progress — Client: Waiting message */}
          {order.status === 'in_progress' && user?.role === 'client' && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
              padding: '0.75rem 1.25rem', borderRadius: 'var(--border-radius-md)',
              color: 'var(--text-secondary)', fontSize: '0.9rem'
            }}>
              <CheckCircle2 size={16} color="var(--primary-color)" />
              <span><strong>Work In Progress:</strong> Freelancer is working on the deliverables. You will be notified when work is submitted for review.</span>
            </div>
          )}

          {/* Submitted — Show Submission Details */}
          {order.status === 'submitted' && submission && (
            <div style={{
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--border-radius-md)',
              overflow: 'hidden'
            }}>
              <div style={{
                backgroundColor: 'var(--bg-secondary)',
                padding: '1rem 1.25rem',
                borderBottom: '1px solid var(--border-color)',
                fontWeight: 700,
                fontSize: '0.95rem',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
              }}>
                <span>Work Submission</span>
                <span className="badge badge-pending" style={{ textTransform: 'uppercase' }}>Awaiting Review</span>
              </div>
              <div style={{ padding: '1.25rem' }}>
                <p style={{ whiteSpace: 'pre-line', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '1rem' }}>
                  {submission.submissionMessage}
                </p>
                {submission.files && submission.files.length > 0 && (
                  <div style={{ marginBottom: '1rem' }}>
                    <strong style={{ fontSize: '0.85rem', display: 'block', marginBottom: '0.5rem' }}>Attached Files / Links:</strong>
                    <ul style={{ paddingLeft: '1.25rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {submission.files.map((file, idx) => (
                        <li key={idx} style={{ marginBottom: '0.25rem' }}>
                          <a href={file} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-color)' }}>{file}</a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Submitted on {new Date(submission.submittedAt).toLocaleString()}
                </div>

                {/* Client: Approve / Request Revision */}
                {user?.role === 'client' && (
                  <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem' }}>
                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                        Review Message (optional for approval, required for revision)
                      </label>
                      <textarea
                        value={reviewMessage}
                        onChange={(e) => {
                          setReviewMessage(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="Provide feedback on the submitted work..."
                        style={{
                          width: '100%', minHeight: '80px', padding: '0.75rem',
                          border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)',
                          fontSize: '0.9rem', fontFamily: 'inherit', resize: 'vertical'
                        }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                        <span style={{ color: (reviewMessage.length > 0 && reviewMessage.trim().length < 10) ? 'var(--color-danger)' : 'var(--text-muted)' }}>
                          {reviewMessage.trim().length < 10 ? `Minimum 10 characters required for revision (currently ${reviewMessage.trim().length})` : '✓ Meets minimum length'}
                        </span>
                        <span style={{ color: 'var(--text-muted)' }}>{reviewMessage.length} characters</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                      <button
                        onClick={handleApproveWork}
                        className="btn btn-primary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                        disabled={reviewLoading}
                      >
                        <CheckCircle2 size={16} /> {reviewLoading ? 'Processing...' : 'Approve & Release Payment'}
                      </button>
                      <button
                        onClick={handleRequestRevision}
                        className="btn btn-secondary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', border: '1px solid var(--border-color)' }}
                        disabled={reviewLoading}
                      >
                        <ShieldAlert size={16} /> {reviewLoading ? 'Processing...' : 'Request Revision (Submit Feedback)'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Freelancer: Waiting for review */}
                {user?.role === 'freelancer' && (
                  <div style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                    Awaiting client review. The client will approve or request a revision.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Completed — Show Final State */}
          {order.status === 'completed' && (
            <div style={{
              border: '1px solid #bbf7d0',
              borderRadius: 'var(--border-radius-md)',
              overflow: 'hidden',
              backgroundColor: '#f0fdf4'
            }}>
              <div style={{
                backgroundColor: '#dcfce7',
                padding: '1rem 1.25rem',
                borderBottom: '1px solid #bbf7d0',
                fontWeight: 700,
                fontSize: '0.95rem',
                color: '#166534',
                display: 'flex', alignItems: 'center', gap: '0.5rem'
              }}>
                <CheckCircle2 size={18} /> Order Completed — Payment Released
              </div>
              {submission && (
                <div style={{ padding: '1.25rem' }}>
                  <p style={{ whiteSpace: 'pre-line', color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '0.75rem' }}>
                    {submission.submissionMessage}
                  </p>
                  {submission.reviewMessage && (
                    <div style={{ marginBottom: '0.75rem', fontSize: '0.85rem' }}>
                      <strong>Client Review:</strong> <span style={{ color: 'var(--text-secondary)' }}>{submission.reviewMessage}</span>
                    </div>
                  )}
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Approved on {submission.reviewedAt ? new Date(submission.reviewedAt).toLocaleString() : 'N/A'}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Order Reviews and Ratings */}
        {order.status === 'completed' && (
          <div style={{
            marginTop: '2rem',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--border-radius-md)',
            overflow: 'hidden'
          }}>
            <div style={{
              backgroundColor: 'var(--bg-secondary)',
              padding: '1rem 1.25rem',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.95rem' }}>
                <Star size={18} color="#f59e0b" fill="#f59e0b" />
                Ratings & Reviews
              </div>
              {reviews.length > 0 && (
                <span className="badge badge-active" style={{ fontSize: '0.8rem' }}>
                  {reviews.length} {reviews.length === 1 ? 'Review' : 'Reviews'}
                </span>
              )}
            </div>

            <div style={{ padding: '1.25rem' }}>
              {/* Review Submission Form if participant has not reviewed yet */}
              {!isAdmin && (!hasReviewed ? (
                <form onSubmit={handleSubmitReview} style={{
                  backgroundColor: 'var(--bg-secondary)',
                  padding: '1.25rem',
                  borderRadius: 'var(--border-radius-sm)',
                  border: '1px solid var(--border-color)',
                  marginBottom: reviews.length > 0 ? '1.5rem' : '0'
                }}>
                  <h4 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.5rem' }}>
                    Leave a Review for {
                      (order.client?._id?.toString() === user?._id?.toString() || user?.role === 'client')
                        ? (order.freelancer?.name || 'Freelancer')
                        : (order.client?.name || 'Client')
                    }
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                    Share your experience working together on this order. Your rating helps build trust across the marketplace.
                  </p>

                  {reviewSuccess && (
                    <div style={{
                      backgroundColor: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      color: '#166534',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--border-radius-sm)',
                      fontSize: '0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      marginBottom: '1rem'
                    }}>
                      <CheckCircle2 size={16} />
                      <span>{reviewSuccess}</span>
                    </div>
                  )}

                  {reviewError && (
                    <div style={{
                      backgroundColor: 'var(--color-danger-light)',
                      color: 'var(--color-danger)',
                      border: '1px solid var(--color-danger)',
                      padding: '0.75rem',
                      borderRadius: 'var(--border-radius-sm)',
                      fontSize: '0.85rem',
                      marginBottom: '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}>
                      <AlertTriangle size={16} />
                      <span>{reviewError}</span>
                    </div>
                  )}

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                      Overall Rating:
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          onMouseEnter={() => setReviewHoverRating(star)}
                          onMouseLeave={() => setReviewHoverRating(0)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            padding: '2px',
                            color: (reviewHoverRating || reviewRating) >= star ? '#f59e0b' : '#d1d5db',
                            transition: 'color 0.15s ease'
                          }}
                          aria-label={`${star} star`}
                        >
                          <Star size={24} fill={(reviewHoverRating || reviewRating) >= star ? '#f59e0b' : 'none'} />
                        </button>
                      ))}
                      <span style={{ marginLeft: '0.5rem', fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                        {(reviewHoverRating || reviewRating)} / 5 Stars
                      </span>
                    </div>
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                      Feedback Comment:
                    </label>
                    <textarea
                      rows={3}
                      className="form-control"
                      value={reviewComment}
                      onChange={(e) => {
                        setReviewComment(e.target.value);
                        if (reviewError) setReviewError(null);
                      }}
                      placeholder="Describe the quality of work, turnaround time, communication, and professionalism..."
                      style={{ width: '100%', resize: 'vertical' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                      <span style={{ color: (reviewComment.length > 0 && reviewComment.trim().length < 5) ? 'var(--color-danger)' : 'var(--text-muted)' }}>
                        {reviewComment.trim().length < 5 ? `Minimum 5 characters (currently ${reviewComment.trim().length})` : '✓ Minimum length satisfied'}
                      </span>
                      <span style={{ color: 'var(--text-muted)' }}>{reviewComment.length}/1000</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    onClick={handleSubmitReview}
                    className="btn btn-primary"
                    disabled={reviewSubmitting}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      cursor: reviewSubmitting ? 'not-allowed' : 'pointer'
                    }}
                  >
                    <Star size={16} fill="white" />
                    {reviewSubmitting ? 'Submitting Feedback...' : 'Submit Feedback'}
                  </button>
                </form>
              ) : (
                <div style={{
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  color: '#166534',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--border-radius-sm)',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginBottom: reviews.length > 0 ? '1.5rem' : '0'
                }}>
                  <CheckCircle2 size={16} />
                  <span>{reviewSuccess || 'You have already submitted your review for this order. Thank you!'}</span>
                </div>
              ))}

              {/* Existing Reviews List */}
              {reviewsLoading ? (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>Loading reviews...</p>
              ) : reviews.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic', margin: 0 }}>
                  No reviews submitted yet for this order.
                </p>
              ) : (
                <div>
                  <h5 style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.75rem', color: 'var(--text-secondary)' }}>
                    Order Reviews
                  </h5>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {reviews.map((rev) => (
                      <div
                        key={rev._id}
                        style={{
                          padding: '1rem',
                          backgroundColor: 'var(--bg-primary)',
                          border: '1px solid var(--border-color)',
                          borderRadius: 'var(--border-radius-sm)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <strong>{rev.reviewer?.name || 'User'}</strong>
                            <span className="badge badge-active" style={{ fontSize: '0.75rem', textTransform: 'capitalize' }}>
                              {rev.reviewer?.role || 'Participant'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                size={14}
                                color={s <= rev.rating ? '#f59e0b' : '#d1d5db'}
                                fill={s <= rev.rating ? '#f59e0b' : 'none'}
                              />
                            ))}
                            <span style={{ fontSize: '0.85rem', fontWeight: 600, marginLeft: '0.25rem' }}>
                              {rev.rating}.0
                            </span>
                          </div>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                          {rev.comment}
                        </p>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                          {new Date(rev.createdAt).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Real-Time Order Discussion & Chat */}
        <div style={{ marginTop: '2.5rem' }}>
          <ChatWindow 
            orderId={id} 
            order={order}
            readOnly={isAdmin}
            counterpart={
              isAdmin
                ? { name: 'Order Discussion (Read-Only)', role: 'Admin Audit' }
                : (user?.role === 'client' || order.client?._id?.toString() === user?._id?.toString())
                  ? order.freelancer 
                  : order.client
            } 
          />
        </div>

        {/* Escrow Payment Panel */}
        <div style={{
          marginTop: '2.5rem',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--border-radius-md)',
          overflow: 'hidden'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-secondary)',
            padding: '1rem 1.25rem',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: 700,
            fontSize: '0.95rem'
          }}>
            <Wallet size={18} color="var(--primary-color)" />
            Escrow Payment
          </div>
          <div style={{ padding: '1.25rem' }}>
            {paymentLoading ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading payment status...</p>
            ) : !payment ? (
              // No payment yet
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block' }}>Payment Status</span>
                    <span className="badge badge-active" style={{ textTransform: 'uppercase', marginTop: '0.25rem' }}>Pending</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block' }}>Amount to Fund</span>
                    <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-color)' }}>
                      ₹{Number(order.amount).toLocaleString()}
                    </span>
                  </div>
                </div>
                {user?.role === 'client' && (
                  <button
                    onClick={handleFundPayment}
                    className="btn btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginTop: '1.25rem', width: '100%', justifyContent: 'center' }}
                    disabled={fundLoading}
                  >
                    <DollarSign size={16} />
                    {fundLoading ? 'Processing Payment...' : 'Fund Payment (Simulated)'}
                  </button>
                )}
                {user?.role === 'freelancer' && (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '1rem', fontStyle: 'italic' }}>
                    Waiting for the client to fund the escrow payment.
                  </p>
                )}
              </div>
            ) : (
              // Payment exists
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block' }}>Payment Status</span>
                    <span className={`badge ${payment.status === 'held' ? 'badge-completed' : payment.status === 'released' ? 'badge-completed' : 'badge-active'}`} style={{ textTransform: 'uppercase', marginTop: '0.25rem' }}>
                      {payment.status === 'held' ? 'Held in Escrow' : payment.status}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block' }}>Escrow Amount</span>
                    <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary-color)' }}>
                      ₹{Number(payment.amount).toLocaleString()}
                    </span>
                  </div>
                </div>
                <div style={{
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--border-radius-md)',
                  padding: '0.75rem 1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  fontSize: '0.85rem'
                }}>
                  <Lock size={16} color="var(--primary-color)" />
                  <div>
                    <div style={{ fontWeight: 600 }}>Transaction ID: {payment.transactionId}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      Method: {payment.paymentMethod} · Funded on {new Date(payment.updatedAt).toLocaleString()}
                    </div>
                  </div>
                </div>
                {payment.status === 'held' && (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '1rem', fontStyle: 'italic' }}>
                    Funds are securely held. Release will occur after work submission and client approval.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Dispute Resolution Section */}
        <div style={{
          marginTop: '2.5rem',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--border-radius-md)',
          overflow: 'hidden'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-secondary)',
            padding: '1rem 1.25rem',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: 700,
            fontSize: '0.95rem'
          }}>
            <AlertTriangle size={18} color="var(--color-danger)" />
            Dispute Resolution Center
          </div>
          <div style={{ padding: '1.25rem' }}>
            {dispute ? (
              <div style={{
                backgroundColor: dispute.status === 'open' ? '#fef2f2' : '#f0fdf4',
                color: dispute.status === 'open' ? '#991b1b' : '#166534',
                border: `1px solid ${dispute.status === 'open' ? '#fecaca' : '#bbf7d0'}`,
                padding: '1.25rem',
                borderRadius: 'var(--border-radius-md)'
              }}>
                <h4 style={{ fontWeight: 700, marginBottom: '0.5rem', fontSize: '1rem' }}>
                  {dispute.status === 'open' ? '⚠️ Open Dispute: Under Admin Review' : 'Settle Resolution: Dispute Settled'}
                </h4>
                <p style={{ fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                  <strong>Dispute filed by:</strong> {dispute.raisedBy?.name || 'User'} ({dispute.raisedBy?.role})
                </p>
                {dispute.gitRepoUrl && (
                  <p style={{ fontSize: '0.9rem', marginBottom: '0.75rem', wordBreak: 'break-all' }}>
                    <strong>Git Repository:</strong>{' '}
                    <a
                      href={dispute.gitRepoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'var(--primary-color)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: 500 }}
                    >
                      {dispute.gitRepoUrl} <ExternalLink size={14} />
                    </a>
                  </p>
                )}
                <p style={{ fontSize: '0.9rem', marginBottom: '0.75rem', whiteSpace: 'pre-line' }}>
                  <strong>Reason:</strong> {dispute.reason}
                </p>
                {dispute.status !== 'open' && (
                  <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid rgba(0,0,0,0.1)' }}>
                    <p style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                      Admin Resolution: {dispute.status === 'resolved_released' ? 'Funds Released to Freelancer' : 'Funds Refunded to Client'}
                    </p>
                    <p style={{ fontSize: '0.9rem', fontStyle: 'italic' }}>
                      <strong>Notes:</strong> {dispute.adminNotes}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div>
                {!isAdmin && !['completed', 'cancelled', 'disputed'].includes(order.status) && payment && payment.status === 'held' ? (
                  <div>
                    <form onSubmit={handleInitiateDispute}>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                        If a conflict arises and you cannot reach an agreement regarding terms or quality, you can escalate this order to an official dispute. An administrator will review your scope, repository, and delivery notes to settle the escrow funds.
                      </p>
                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                          Git Repository URL *
                        </label>
                        <input
                          type="url"
                          value={gitRepoUrl}
                          onChange={(e) => setGitRepoUrl(e.target.value)}
                          placeholder="https://github.com/organization/repository"
                          className="form-control"
                          style={{ width: '100%' }}
                          required
                        />
                      </div>
                      <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                          Reason for Dispute *
                        </label>
                        <textarea
                          value={disputeReason}
                          onChange={(e) => setDisputeReason(e.target.value)}
                          placeholder="Detail the issues, missing deliverables, or communication problems..."
                          style={{
                            width: '100%', minHeight: '80px', padding: '0.75rem',
                            border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)',
                            fontSize: '0.9rem', fontFamily: 'inherit', resize: 'vertical'
                          }}
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className="btn btn-secondary"
                        style={{ borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }}
                      >
                        File Dispute
                      </button>
                    </form>

                    {/* Confirmation Dialog Modal */}
                    {showDisputeConfirm && (
                      <div style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.5)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1000,
                        padding: '1rem'
                      }}>
                        <div className="card" style={{ maxWidth: '520px', width: '100%', padding: '2rem', boxShadow: '0 10px 25px rgba(0,0,0,0.15)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--color-danger)' }}>
                            <AlertTriangle size={24} />
                            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0 }}>Confirm Dispute Submission</h3>
                          </div>
                          <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', lineHeight: 1.6, marginBottom: '1.25rem', backgroundColor: '#fef2f2', border: '1px solid #fecaca', padding: '1rem', borderRadius: 'var(--border-radius-md)' }}>
                            Once you submit this dispute, you cannot withdraw or cancel it yourself. The dispute will be sent to the admin for review and resolution. Please verify that your Git repository link and dispute details are correct before proceeding.
                          </p>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', wordBreak: 'break-all' }}>
                            <div style={{ marginBottom: '0.5rem' }}><strong>Git Repository:</strong> {gitRepoUrl}</div>
                            <div><strong>Dispute Reason:</strong> {disputeReason}</div>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                            <button
                              type="button"
                              onClick={() => setShowDisputeConfirm(false)}
                              className="btn btn-secondary"
                              disabled={disputeLoading}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={handleConfirmDispute}
                              className="btn btn-primary"
                              style={{ backgroundColor: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}
                              disabled={disputeLoading}
                            >
                              {disputeLoading ? 'Submitting...' : 'Submit Dispute'}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontStyle: 'italic' }}>
                    {isAdmin
                      ? 'No dispute has been filed for this order.'
                      : 'Disputes can only be raised on active orders with held escrow payments.'}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Change Requests Section */}
        <div style={{
          marginTop: '2.5rem',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--border-radius-md)',
          overflow: 'hidden'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-secondary)',
            padding: '1rem 1.25rem',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: 700,
            fontSize: '0.95rem'
          }}>
            <Clock size={18} color="var(--primary-color)" />
            Terms Change Requests
          </div>
          <div style={{ padding: '1.25rem' }}>
            {/* Propose Change Form */}
            {!isAdmin && order.status === 'in_progress' && !changeRequests.some(r => r.status === 'pending') && (
              <form onSubmit={handleProposeChange} style={{ marginBottom: '2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
                <h4 style={{ fontWeight: 700, marginBottom: '1rem', fontSize: '1rem' }}>Propose Terms Adjustment</h4>
                <div className="grid grid-2" style={{ gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                      Proposed Budget (₹) *
                    </label>
                    <input
                      type="number"
                      value={proposeAmount}
                      onChange={(e) => setProposeAmount(e.target.value)}
                      placeholder="e.g. 28000"
                      className="form-control"
                      style={{ width: '100%' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                      Proposed Delivery Time (Days) *
                    </label>
                    <input
                      type="number"
                      value={proposeDeliveryTime}
                      onChange={(e) => setProposeDeliveryTime(e.target.value)}
                      placeholder="e.g. 18"
                      className="form-control"
                      style={{ width: '100%' }}
                      required
                    />
                  </div>
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    What is changing? *
                  </label>
                  <input
                    type="text"
                    value={proposeDesc}
                    onChange={(e) => setProposeDesc(e.target.value)}
                    placeholder="e.g. Adding payment module and extending deadline by 4 days"
                    className="form-control"
                    style={{ width: '100%' }}
                    required
                  />
                </div>
                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                    Reason for changes *
                  </label>
                  <textarea
                    value={proposeReason}
                    onChange={(e) => setProposeReason(e.target.value)}
                    placeholder="Provide a justification for this terms modification request..."
                    style={{
                      width: '100%', minHeight: '60px', padding: '0.75rem',
                      border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)',
                      fontSize: '0.9rem', fontFamily: 'inherit', resize: 'vertical'
                    }}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={changeLoading}>
                  Propose Changes
                </button>
              </form>
            )}

            {/* List of Change Requests */}
            <div>
              <h4 style={{ fontWeight: 700, marginBottom: '1rem', fontSize: '1rem' }}>Request History</h4>
              {changeRequests.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontStyle: 'italic' }}>
                  No change requests proposed yet.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {changeRequests.map((req) => (
                    <div key={req._id} className="card" style={{ padding: '1.25rem', border: '1px solid var(--border-color)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          Requested by: <strong>{req.requestedBy?.name || 'User'}</strong>
                        </span>
                        <span className={`badge ${req.status === 'accepted' ? 'badge-completed' : req.status === 'rejected' ? 'badge-danger' : 'badge-pending'}`} style={{ textTransform: 'uppercase' }}>
                          {req.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                        <div style={{ marginBottom: '0.25rem' }}><strong>Change:</strong> {req.description}</div>
                        <div><strong>Reason:</strong> {req.reason}</div>
                      </div>
                      <div style={{
                        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem',
                        backgroundColor: 'var(--bg-secondary)', padding: '0.75rem 1rem',
                        borderRadius: 'var(--border-radius-md)', fontSize: '0.85rem', marginBottom: '0.75rem'
                      }} className="grid-responsive-layout">
                        <div>
                          <strong>Amount:</strong> ₹{req.previousAmount.toLocaleString()} → <span style={{ color: 'var(--primary-color)', fontWeight: 600 }}>₹{req.proposedAmount.toLocaleString()}</span>
                        </div>
                        <div>
                          <strong>Timeline:</strong> {req.previousDeliveryTime} days → <span style={{ color: 'var(--primary-color)', fontWeight: 600 }}>{req.proposedDeliveryTime} days</span>
                        </div>
                      </div>

                      {req.status === 'pending' && (
                        <div>
                          {!isAdmin && req.requestedBy?._id?.toString() !== user?._id?.toString() ? (
                            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                              <button
                                onClick={() => handleRespondChange(req._id, 'accepted')}
                                className="btn btn-primary btn-sm"
                                disabled={changeLoading}
                              >
                                Accept Changes
                              </button>
                              <button
                                onClick={() => handleRespondChange(req._id, 'rejected')}
                                className="btn btn-secondary btn-sm"
                                style={{ borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }}
                                disabled={changeLoading}
                              >
                                Reject Changes
                              </button>
                            </div>
                          ) : (
                            <p style={{ fontStyle: 'italic', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              {isAdmin ? 'Pending response between participants.' : 'Awaiting response from other party.'}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      <style>{`
        @media (max-width: 600px) {
          .grid-responsive-layout {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default OrderDetails;
