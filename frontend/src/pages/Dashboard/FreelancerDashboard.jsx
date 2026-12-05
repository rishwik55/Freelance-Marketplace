import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { Search } from 'lucide-react';

const FreelancerDashboard = () => {
  const { user, token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchDashboardData = async () => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const [ordRes, gigRes] = await Promise.all([
          fetch(`${BACKEND_URL}/api/orders/my`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          fetch(`${BACKEND_URL}/api/gigs/my`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);

        const ordData = await ordRes.json();
        const gigData = await gigRes.json();

        if (!ordRes.ok) {
          throw new Error(ordData.message || 'Failed to fetch orders.');
        }
        if (!gigRes.ok) {
          throw new Error(gigData.message || 'Failed to fetch gigs.');
        }

        if (isMounted) {
          setOrders(ordData.orders || []);
          setGigs(gigData.gigs || []);
        }
      } catch (err) {
        if (isMounted) {
          console.error('Freelancer dashboard fetch error:', err);
          setError(err.message || 'Failed to load workspace data.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      isMounted = false;
    };
  }, [token]);

  // Total Earnings: sum of completed orders
  const totalEarnings = orders
    .filter((o) => o.status === 'completed')
    .reduce((sum, o) => sum + (Number(o.amount) || 0), 0);

  // Escrow in Progress / Held: sum of active orders
  const escrowHeld = orders
    .filter((o) => ['pending', 'in_progress', 'submitted', 'disputed'].includes(o.status))
    .reduce((sum, o) => sum + (Number(o.amount) || 0), 0);

  // Active Tasks: count of orders in active lifecycle
  const activeOrdersCount = orders.filter((o) =>
    ['pending', 'in_progress', 'submitted', 'disputed'].includes(o.status)
  ).length;

  // My Gigs count
  const myGigsCount = gigs.length;

  const formatDeadline = (order) => {
    if (order.createdAt && order.deliveryTime) {
      const deadlineDate = new Date(new Date(order.createdAt).getTime() + order.deliveryTime * 24 * 60 * 60 * 1000);
      return deadlineDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    }
    return order.deliveryTime ? `${order.deliveryTime} Days` : 'N/A';
  };

  const getEscrowStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return <span className="badge badge-completed">Released</span>;
      case 'cancelled':
        return <span className="badge badge-danger">Refunded</span>;
      default:
        return <span className="badge badge-pending">Held</span>;
    }
  };

  const getOrderStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="badge badge-pending">Pending</span>;
      case 'in_progress':
        return <span className="badge badge-active">In Progress</span>;
      case 'submitted':
        return <span className="badge badge-completed">Submitted</span>;
      case 'completed':
        return <span className="badge badge-completed">Completed</span>;
      case 'disputed':
        return <span className="badge badge-danger">Disputed</span>;
      case 'cancelled':
        return <span className="badge badge-danger">Cancelled</span>;
      default:
        return <span className="badge badge-active">{status}</span>;
    }
  };

  const getFreelancerOrderAction = (order) => {
    if (order.status === 'in_progress') {
      return (
        <Link
          to={`/orders/${order._id}`}
          className="btn btn-secondary btn-sm"
          style={{ padding: '4px 8px', fontSize: '0.8rem' }}
        >
          Submit Work
        </Link>
      );
    }
    if (order.status === 'submitted') {
      return (
        <Link
          to={`/orders/${order._id}`}
          className="btn btn-secondary btn-sm"
          style={{ padding: '4px 8px', fontSize: '0.8rem' }}
        >
          View Submission
        </Link>
      );
    }
    if (order.status === 'disputed') {
      return (
        <Link
          to={`/orders/${order._id}`}
          className="btn btn-secondary btn-sm"
          style={{ padding: '4px 8px', fontSize: '0.8rem' }}
        >
          View Dispute
        </Link>
      );
    }
    return (
      <Link
        to={`/orders/${order._id}`}
        className="btn btn-secondary btn-sm"
        style={{ padding: '4px 8px', fontSize: '0.8rem' }}
      >
        View Order
      </Link>
    );
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <main className="dashboard-content">
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">Freelancer Workspace</h1>
            <p className="page-subtitle">
              Welcome back, <span style={{ fontWeight: 600, color: 'var(--primary-color)' }}>{user?.name || 'Freelancer'}</span>! Manage active tasks and gigs.
            </p>
          </div>
          <Link to="/freelancer/projects" className="btn btn-primary btn-sm">
            <Search size={16} /> Browse Open Jobs
          </Link>
        </div>

        {/* Real Stats Cards */}
        <div className="grid grid-4" style={{ marginBottom: '2.5rem' }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Total Earnings</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-success)' }}>
              ₹{totalEarnings.toLocaleString()}
            </span>
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Escrow Held</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--primary-color)' }}>
              ₹{escrowHeld.toLocaleString()}
            </span>
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Active Orders</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800 }}>{activeOrdersCount}</span>
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>My Gigs</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800 }}>{myGigsCount}</span>
          </div>
        </div>

        {/* Active Tasks table */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Active Tasks</h2>
          {orders.length > 0 && (
            <Link to="/freelancer/orders" style={{ fontSize: '0.875rem', color: 'var(--primary-color)', fontWeight: 600 }}>
              View All Orders &rarr;
            </Link>
          )}
        </div>

        {error && (
          <div
            style={{
              backgroundColor: 'var(--color-danger-light)',
              color: 'var(--color-danger)',
              border: '1px solid var(--color-danger)',
              padding: '1rem',
              borderRadius: 'var(--border-radius-md)',
              marginBottom: '1.5rem'
            }}
          >
            {error}
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
            Loading workspace data...
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Client</th>
                  <th>Price</th>
                  <th>Deadline</th>
                  <th>Escrow</th>
                  <th>Task Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)' }}>
                      No active tasks found.{' '}
                      <Link to="/freelancer/projects" style={{ color: 'var(--primary-color)', fontWeight: 600 }}>
                        Browse open jobs
                      </Link>{' '}
                      to submit proposals.
                    </td>
                  </tr>
                ) : (
                  orders.slice(0, 10).map((order) => (
                    <tr key={order._id}>
                      <td style={{ fontWeight: 600 }}>{order.project?.title || 'Active Order Listing'}</td>
                      <td>{order.client?.name || 'N/A'}</td>
                      <td>₹{Number(order.amount).toLocaleString()}</td>
                      <td>{formatDeadline(order)}</td>
                      <td>{getEscrowStatusBadge(order.status)}</td>
                      <td>{getOrderStatusBadge(order.status)}</td>
                      <td>{getFreelancerOrderAction(order)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};

export default FreelancerDashboard;
