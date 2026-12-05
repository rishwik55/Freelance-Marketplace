import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { Calendar, User, ShieldCheck, ArrowLeft, Star, Mail } from 'lucide-react';

const GigDetails = () => {
  const { id } = useParams();
  const { token, user } = useAuth();
  const [gig, setGig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  useEffect(() => {
    const fetchGigDetails = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${BACKEND_URL}/api/gigs/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.message || 'Failed to retrieve gig details.');
        }
        setGig(json.gig);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    const fetchReviews = async () => {
      setReviewsLoading(true);
      try {
        const res = await fetch(`${BACKEND_URL}/api/reviews/gig/${id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (res.ok) {
          const json = await res.json();
          setReviews(json.reviews || []);
        }
      } catch (err) {
        console.error('Error fetching gig reviews:', err);
      } finally {
        setReviewsLoading(false);
      }
    };

    fetchGigDetails();
    fetchReviews();
  }, [id, token]);

  const backNav = user?.role === 'client'
    ? { to: '/client/gigs', label: 'Back to Browse Gigs' }
    : user?.role === 'freelancer'
      ? { to: '/freelancer/gigs', label: 'Back to My Gigs' }
      : user?.role === 'admin'
        ? { to: '/admin/dashboard', label: 'Back to Admin Dashboard' }
        : { to: '/', label: 'Back to Home' };

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '4rem' }}>
        <p>Loading gig details...</p>
      </div>
    );
  }

  if (error || !gig) {
    return (
      <div className="container">
        <Link to={backNav.to} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', fontWeight: 500 }}>
          <ArrowLeft size={16} /> {backNav.label}
        </Link>
        <div style={{
          backgroundColor: 'var(--color-danger-light)',
          color: 'var(--color-danger)',
          border: '1px solid var(--color-danger)',
          padding: '1.5rem',
          borderRadius: 'var(--border-radius-md)'
        }}>
          <h3 style={{ fontWeight: 700, marginBottom: '0.5rem' }}>Failed to Load Gig</h3>
          <p>{error || 'Gig listing could not be found.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '850px' }}>
      <Link to={backNav.to} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', fontWeight: 500 }}>
        <ArrowLeft size={16} /> {backNav.label}
      </Link>

      <div className="card" style={{ padding: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <span className="badge badge-active" style={{ marginBottom: '0.75rem' }}>{gig.category}</span>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--secondary-color)', lineHeight: 1.2 }}>
              {gig.title}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                <User size={16} />
                <span>By <strong>{gig.freelancer?.name || 'Freelancer'}</strong></span>
              </div>
              <span style={{ color: 'var(--border-color)' }}>|</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.9rem' }}>
                <Star size={14} color="#f59e0b" fill="#f59e0b" />
                <span>{(gig.rating ?? 0).toFixed(1)} ({gig.reviewCount ?? 0} reviews)</span>
              </div>
            </div>
          </div>
          
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'block', fontWeight: 600 }}>Starting Price</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--primary-color)' }}>
              ₹{Number(gig.price).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Info stats bar */}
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
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Expected Delivery</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', fontWeight: 600 }}>
              <Calendar size={16} color="var(--primary-color)" />
              <span>{gig.deliveryTime} Days</span>
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Listing Status</span>
            <div style={{ marginTop: '0.25rem' }}>
              <span className={`badge ${gig.status === 'active' ? 'badge-completed' : 'badge-danger'}`} style={{ textTransform: 'uppercase', padding: '0.3rem 0.75rem' }}>
                {gig.status}
              </span>
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>Freelancer Contacts</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', fontSize: '0.9rem', fontWeight: 600 }}>
              <Mail size={16} color="var(--text-secondary)" />
              <span>{gig.freelancer?.email || 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* Detailed Description */}
        <div style={{ marginBottom: '2rem' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.75rem' }}>Service Details</h3>
          <p style={{ whiteSpace: 'pre-line', color: 'var(--text-secondary)', fontSize: '1.05rem', lineHeight: 1.6 }}>
            {gig.description}
          </p>
        </div>

        {/* Skills Badges */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.75rem' }}>Skills & Tools Included</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {gig.skills && gig.skills.map((skill, idx) => (
              <span key={idx} className="badge badge-active" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                {skill}
              </span>
            ))}
            {(!gig.skills || gig.skills.length === 0) && (
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>No skills tag listed.</span>
            )}
          </div>
        </div>

        {/* Customer Reviews Section */}
        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem', marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Client Reviews & Ratings</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.9rem', fontWeight: 600 }}>
              <Star size={16} color="#f59e0b" fill="#f59e0b" />
              <span>{(gig.rating ?? 0).toFixed(1)} ({gig.reviewCount ?? 0} {gig.reviewCount === 1 ? 'review' : 'reviews'})</span>
            </div>
          </div>

          {reviewsLoading ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>
              No reviews received yet for this freelancer.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {reviews.map((rev) => (
                <div
                  key={rev._id}
                  style={{
                    padding: '1rem',
                    backgroundColor: 'var(--bg-secondary)',
                    borderRadius: 'var(--border-radius-sm)',
                    border: '1px solid var(--border-color)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <div>
                      <strong>{rev.reviewer?.name || 'Verified Client'}</strong>
                      {rev.order?.title && (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>
                          • {rev.order.title}
                        </span>
                      )}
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
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Service engagement guidance */}
        <div style={{
          marginTop: '2.5rem',
          backgroundColor: 'var(--bg-secondary)',
          color: 'var(--text-secondary)',
          border: '1px solid var(--border-color)',
          padding: '1.25rem',
          borderRadius: 'var(--border-radius-md)',
          fontSize: '0.9rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: '260px' }}>
            <ShieldCheck size={20} color="var(--primary-color)" />
            <span>
              <strong style={{ color: 'var(--text-primary)' }}>Interested in this service?</strong> Post a project with your scope and requirements to receive custom proposals under escrow protection.
            </span>
          </div>
          {user?.role === 'client' && (
            <Link to="/client/projects/new" className="btn btn-primary btn-sm">
              Post a Project
            </Link>
          )}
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

export default GigDetails;
