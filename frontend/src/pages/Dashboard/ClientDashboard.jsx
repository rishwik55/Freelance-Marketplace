import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { PlusCircle } from 'lucide-react';

const ClientDashboard = () => {
  const { user, token } = useAuth();
  const [projects, setProjects] = useState([]);
  const [orders, setOrders] = useState([]);
  const [pendingProposalsCount, setPendingProposalsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchDashboardData = async () => {
      if (!token) return;
      setLoading(true);
      setError(null);
      try {
        const [projRes, ordRes] = await Promise.all([
          fetch(`${BACKEND_URL}/api/projects/my`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          fetch(`${BACKEND_URL}/api/orders/my`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);

        const projData = await projRes.json();
        const ordData = await ordRes.json();

        if (!projRes.ok) {
          throw new Error(projData.message || 'Failed to fetch projects.');
        }
        if (!ordRes.ok) {
          throw new Error(ordData.message || 'Failed to fetch orders.');
        }

        const myProjects = projData.projects || [];
        const myOrders = ordData.orders || [];

        if (isMounted) {
          setProjects(myProjects);
          setOrders(myOrders);
        }

        // Fetch pending offers across projects
        if (myProjects.length > 0) {
          const offerPromises = myProjects.map((p) =>
            fetch(`${BACKEND_URL}/api/offers/project/${p._id}`, {
              headers: { Authorization: `Bearer ${token}` }
            })
              .then((res) => (res.ok ? res.json() : { offers: [] }))
              .catch(() => ({ offers: [] }))
          );

          const offersResults = await Promise.all(offerPromises);
          const totalPending = offersResults.reduce((acc, curr) => {
            const pending = (curr.offers || []).filter((o) => o.status === 'pending').length;
            return acc + pending;
          }, 0);

          if (isMounted) {
            setPendingProposalsCount(totalPending);
          }
        }
      } catch (err) {
        if (isMounted) {
          console.error('Client dashboard fetch error:', err);
          setError(err.message || 'Failed to load dashboard data.');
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

  // Escrow Held: sum of amounts for orders in progress or under review
  const escrowHeld = orders
    .filter((o) => ['pending', 'in_progress', 'submitted', 'disputed'].includes(o.status))
    .reduce((sum, o) => sum + (Number(o.amount) || 0), 0);

  // Active Projects: status === 'open'
  const activeProjectsCount = projects.filter((p) => p.status === 'open').length;

  // Completed Orders: status === 'completed'
  const completedOrdersCount = orders.filter((o) => o.status === 'completed').length;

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

  const getClientOrderAction = (order) => {
    if (order.status === 'submitted') {
      return (
        <Link
          to={`/orders/${order._id}`}
          className="btn btn-secondary btn-sm"
          style={{ padding: '4px 8px', fontSize: '0.8rem' }}
        >
          Review Work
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
            <h1 className="page-title">Client Workspace</h1>
            <p className="page-subtitle">
              Welcome back, <span style={{ fontWeight: 600, color: 'var(--primary-color)' }}>{user?.name || 'Client'}</span>! Manage listings and track escrow agreements.
            </p>
          </div>
          <Link to="/client/projects/new" className="btn btn-primary btn-sm">
            <PlusCircle size={16} /> Post New Project
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-4" style={{ marginBottom: '2.5rem' }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Escrow Held</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--primary-color)' }}>
              ₹{escrowHeld.toLocaleString()}
            </span>
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Active Projects</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800 }}>{activeProjectsCount}</span>
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Pending Proposals</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800 }}>{pendingProposalsCount}</span>
          </div>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Completed Orders</span>
            <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-success)' }}>
              {completedOrdersCount}
            </span>
          </div>
        </div>

        {/* Active Contracts & Orders table */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Active Contracts & Orders</h2>
          {orders.length > 0 && (
            <Link to="/client/orders" style={{ fontSize: '0.875rem', color: 'var(--primary-color)', fontWeight: 600 }}>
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
                  <th>Project Name</th>
                  <th>Freelancer</th>
                  <th>Budget</th>
                  <th>Escrow Status</th>
                  <th>Order Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-secondary)' }}>
                      No contracts or orders found yet.{' '}
                      <Link to="/client/projects/new" style={{ color: 'var(--primary-color)', fontWeight: 600 }}>
                        Post a project
                      </Link>{' '}
                      to get started.
                    </td>
                  </tr>
                ) : (
                  orders.slice(0, 10).map((order) => (
                    <tr key={order._id}>
                      <td style={{ fontWeight: 600 }}>{order.project?.title || 'Order Listing'}</td>
                      <td>{order.freelancer?.name || 'N/A'}</td>
                      <td>₹{Number(order.amount).toLocaleString()}</td>
                      <td>{getEscrowStatusBadge(order.status)}</td>
                      <td>{getOrderStatusBadge(order.status)}</td>
                      <td>{getClientOrderAction(order)}</td>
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

export default ClientDashboard;
