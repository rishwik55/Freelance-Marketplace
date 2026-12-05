import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import { DollarSign, Clock, ArrowRight } from 'lucide-react';

const MyOrders = () => {
  const { token, user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${BACKEND_URL}/api/orders/my`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.message || 'Failed to retrieve orders.');
        }
        setOrders(json.orders);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [token]);

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'pending':
        return 'badge-active';
      case 'in_progress':
        return 'badge-pending';
      case 'submitted':
        return 'badge-completed';
      case 'completed':
        return 'badge-completed';
      case 'cancelled':
        return 'badge-danger';
      default:
        return 'badge-active';
    }
  };

  const getStatusLabel = (status) => {
    if (status === 'in_progress') return 'In Progress';
    return status;
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard-content">
        <div className="page-header" style={{ marginBottom: '1.5rem' }}>
          <h1 className="page-title">Active Orders</h1>
          <p className="page-subtitle">
            {user?.role === 'client' 
              ? 'Track development progress and escrow funds for active hires.'
              : 'Manage milestones, start development, and submit final deliverables.'}
          </p>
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
            <p>Loading your orders...</p>
          </div>
        ) : orders.length === 0 ? (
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
            <h3>No Orders Formulated Yet</h3>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '400px' }}>
              {user?.role === 'client'
                ? 'Create an order from your active agreements page to launch project milestones.'
                : 'Contracts will appear here as soon as a client initializes an order from your accepted agreements.'}
            </p>
            {user?.role === 'client' && (
              <Link to="/client/agreements" className="btn btn-primary">Go to My Agreements</Link>
            )}
          </div>
        ) : (
          <div className="grid grid-2" style={{ gap: '1.5rem' }}>
            {orders.map((order) => (
              <div key={order._id} className="card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                  <span className="badge badge-active" style={{ fontSize: '0.7rem' }}>
                    {order.project?.category || 'General Service'}
                  </span>
                  <span className={`badge ${getStatusBadgeClass(order.status)}`} style={{ textTransform: 'uppercase', fontSize: '0.7rem' }}>
                    {getStatusLabel(order.status)}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--secondary-color)' }}>
                  {order.project?.title || 'Active Order Listing'}
                </h3>

                <div style={{
                  display: 'flex',
                  gap: '1.5rem',
                  marginBottom: '1rem',
                  fontSize: '0.85rem',
                  color: 'var(--text-secondary)',
                  marginTop: '0.5rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <DollarSign size={14} color="var(--primary-color)" />
                    <span style={{ fontWeight: 700, color: 'var(--primary-color)' }}>
                      ₹{Number(order.amount).toLocaleString()}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Clock size={14} />
                    <span>{order.deliveryTime} Days</span>
                  </div>
                </div>

                <div style={{
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '1rem',
                  marginTop: 'auto',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {user?.role === 'client' 
                      ? `Freelancer: ${order.freelancer?.name || 'N/A'}`
                      : `Client: ${order.client?.name || 'N/A'}`}
                  </span>
                  <Link 
                    to={`/orders/${order._id}`} 
                    className="btn btn-secondary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                  >
                    Manage Order <ArrowRight size={14} />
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

export default MyOrders;
