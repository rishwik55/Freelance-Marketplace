import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, BACKEND_URL } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { 
  Briefcase, 
  Bell, 
  MessageSquare, 
  Menu, 
  X, 
  User, 
  LogOut, 
  Check, 
  FileText,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Star
} from 'lucide-react';

const formatTimeAgo = (dateString) => {
  if (!dateString) return '';
  const now = new Date();
  const date = new Date(dateString);
  const seconds = Math.floor((now - date) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

const getNotificationIcon = (type) => {
  switch (type) {
    case 'proposal_submitted':
    case 'offer_accepted':
      return <FileText size={16} color="var(--primary-color)" />;
    case 'work_submitted':
    case 'work_approved':
      return <CheckCircle2 size={16} color="#16a34a" />;
    case 'revision_requested':
    case 'change_request_created':
    case 'change_request_responded':
      return <RefreshCw size={16} color="#d97706" />;
    case 'dispute_raised':
    case 'dispute_resolved':
      return <AlertTriangle size={16} color="#dc2626" />;
    case 'review_received':
      return <Star size={16} color="#f59e0b" fill="#f59e0b" />;
    case 'message_received':
      return <MessageSquare size={16} color="var(--primary-color)" />;
    default:
      return <Bell size={16} color="var(--primary-color)" />;
  }
};

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, token, logout } = useAuth();
  const { socket } = useSocket();
  const location = useLocation();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef(null);

  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    setIsOpen(false);
    logout();
    navigate('/login');
  };

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  // Fetch notifications for the authenticated user
  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${BACKEND_URL}/api/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.notifications) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  }, [token]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Socket.IO real-time notification listener
  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (notification) => {
      setNotifications((prev) => {
        if (prev.some((n) => n._id === notification._id)) return prev;
        return [notification, ...prev];
      });
      setUnreadCount((prev) => prev + 1);
    };

    socket.on('new_notification', handleNewNotification);

    return () => {
      socket.off('new_notification', handleNewNotification);
    };
  }, [socket]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Mark single notification as read and optionally navigate
  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        const res = await fetch(`${BACKEND_URL}/api/notifications/${notif._id}/read`, {
          method: 'PATCH',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          setNotifications((prev) =>
            prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
          );
          setUnreadCount((prev) => Math.max(0, prev - 1));
        }
      } catch (err) {
        console.error('Failed to mark notification read:', err);
      }
    }

    setShowNotifications(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  // Mark all notifications as read
  const handleMarkAllRead = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/notifications/read-all`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
      }
    } catch (err) {
      console.error('Failed to mark all notifications read:', err);
    }
  };

  return (
    <nav className="navbar" style={{ position: 'sticky', top: 0, zIndex: 1000, backgroundColor: '#ffffff', borderBottom: '1px solid var(--border-color)' }}>
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '100%', padding: '0 1.5rem' }}>
        <Link to="/" className="navbar-brand" onClick={() => setIsOpen(false)}>
          <Briefcase size={24} />
          <span>Freelance</span>Marketplace
        </Link>

        {/* Desktop Navigation Links */}
        <div className="desktop-nav">
          <ul className="nav-links">
            <li>
              <Link to="/" className={`nav-link ${isActive('/') ? 'active' : ''}`}>
                Home
              </Link>
            </li>
            {user && (
              <>
                {user.role === 'client' && (
                  <li>
                    <Link to="/client/dashboard" className={`nav-link ${isActive('/client/dashboard') ? 'active' : ''}`}>
                      Client Panel
                    </Link>
                  </li>
                )}
                {user.role === 'freelancer' && (
                  <li>
                    <Link to="/freelancer/dashboard" className={`nav-link ${isActive('/freelancer/dashboard') ? 'active' : ''}`}>
                      Freelancer Panel
                    </Link>
                  </li>
                )}
                {user.role === 'admin' && (
                  <li>
                    <Link to="/admin/dashboard" className={`nav-link ${isActive('/admin/dashboard') ? 'active' : ''}`}>
                      Admin Panel
                    </Link>
                  </li>
                )}
              </>
            )}
          </ul>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {user ? (
              <>
                {/* Messages Link (Client & Freelancer only) */}
                {user.role !== 'admin' && (
                  <Link to="/messages" className="nav-link" style={{ padding: '8px', display: 'flex', alignItems: 'center' }} title="Messages">
                    <MessageSquare size={20} />
                  </Link>
                )}

                {/* Notifications Bell & Dropdown */}
                <div style={{ position: 'relative' }} ref={dropdownRef}>
                  <button
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="nav-link"
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      cursor: 'pointer',
                      position: 'relative'
                    }}
                    title="Notifications"
                    aria-label="Notifications"
                  >
                    <Bell size={20} color={unreadCount > 0 ? 'var(--primary-color)' : 'currentColor'} />
                    {unreadCount > 0 && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '2px',
                          right: '2px',
                          backgroundColor: '#ef4444',
                          color: '#ffffff',
                          borderRadius: '50%',
                          width: '18px',
                          height: '18px',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          lineHeight: 1
                        }}
                      >
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {/* Notifications Dropdown Panel */}
                  {showNotifications && (
                    <div
                      style={{
                        position: 'absolute',
                        right: 0,
                        top: 'calc(100% + 8px)',
                        width: '360px',
                        maxWidth: '90vw',
                        backgroundColor: '#ffffff',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--border-radius-md)',
                        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                        zIndex: 1100,
                        overflow: 'hidden'
                      }}
                    >
                      {/* Header */}
                      <div
                        style={{
                          padding: '0.85rem 1rem',
                          borderBottom: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-secondary)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                            Notifications
                          </span>
                          {unreadCount > 0 && (
                            <span
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                padding: '0.1rem 0.4rem',
                                borderRadius: '10px',
                                backgroundColor: 'var(--primary-light)',
                                color: 'var(--primary-color)'
                              }}
                            >
                              {unreadCount} unread
                            </span>
                          )}
                        </div>
                        {unreadCount > 0 && (
                          <button
                            onClick={handleMarkAllRead}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--primary-color)',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              padding: 0
                            }}
                          >
                            <Check size={14} /> Mark all read
                          </button>
                        )}
                      </div>

                      {/* Notification List */}
                      <div style={{ maxHeight: '380px', overflowY: 'auto' }}>
                        {notifications.length === 0 ? (
                          <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                            <Bell size={32} style={{ opacity: 0.3, margin: '0 auto 0.5rem' }} />
                            <p style={{ fontSize: '0.9rem', margin: 0 }}>No notifications yet</p>
                          </div>
                        ) : (
                          notifications.map((notif) => (
                            <div
                              key={notif._id}
                              onClick={() => handleNotificationClick(notif)}
                              style={{
                                padding: '0.85rem 1rem',
                                borderBottom: '1px solid var(--border-color)',
                                backgroundColor: notif.isRead ? '#ffffff' : '#f0f9ff',
                                cursor: 'pointer',
                                transition: 'background-color 0.15s ease',
                                display: 'flex',
                                gap: '0.75rem',
                                alignItems: 'flex-start'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = notif.isRead ? '#f8fafc' : '#e0f2fe';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = notif.isRead ? '#ffffff' : '#f0f9ff';
                              }}
                            >
                              <div
                                style={{
                                  marginTop: '2px',
                                  padding: '6px',
                                  borderRadius: '8px',
                                  backgroundColor: notif.isRead ? 'var(--bg-secondary)' : '#e0f2fe',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0
                                }}
                              >
                                {getNotificationIcon(notif.type)}
                              </div>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <p
                                  style={{
                                    fontSize: '0.875rem',
                                    color: 'var(--text-primary)',
                                    margin: 0,
                                    lineHeight: 1.4,
                                    fontWeight: notif.isRead ? 400 : 600,
                                    wordBreak: 'break-word'
                                  }}
                                >
                                  {notif.message}
                                </p>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.35rem' }}>
                                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                    {formatTimeAgo(notif.createdAt)}
                                  </span>
                                  {!notif.isRead && (
                                    <span
                                      style={{
                                        width: '6px',
                                        height: '6px',
                                        borderRadius: '50%',
                                        backgroundColor: 'var(--primary-color)',
                                        display: 'inline-block'
                                      }}
                                    />
                                  )}
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
                
                {/* User Info & Role Badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderLeft: '1px solid var(--border-color)', paddingLeft: '1.25rem' }}>
                  <User size={18} color="var(--text-secondary)" />
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{user.name}</span>
                    <span style={{ 
                      fontSize: '0.7rem', 
                      fontWeight: 600,
                      alignSelf: 'flex-start',
                      padding: '0.05rem 0.35rem', 
                      borderRadius: '4px', 
                      background: 'var(--primary-light)', 
                      color: 'var(--primary-color)', 
                      textTransform: 'capitalize' 
                    }}>
                      {user.role}
                    </span>
                  </div>
                </div>

                {/* Logout Button */}
                <button 
                  onClick={handleLogout} 
                  className="btn btn-secondary btn-sm" 
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.4rem 0.75rem' }}
                  title="Logout"
                >
                  <LogOut size={14} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm">Login</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile menu button */}
        <div className="mobile-menu-btn">
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className="nav-link"
            style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', position: 'relative', padding: '8px' }}
            aria-label="Toggle navigation menu"
            aria-expanded={isOpen}
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
            {!isOpen && user && unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '4px',
                  right: '4px',
                  width: '9px',
                  height: '9px',
                  borderRadius: '50%',
                  backgroundColor: '#ef4444'
                }}
              />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            backgroundColor: '#ffffff',
            borderBottom: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-md)',
            padding: '1rem 1.5rem 1.25rem',
            zIndex: 999,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
            maxHeight: 'calc(100vh - var(--header-height))',
            overflowY: 'auto'
          }}
        >
          {user && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <User size={18} color="var(--text-secondary)" />
                <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>{user.name}</span>
              </div>
              <span style={{
                fontSize: '0.7rem',
                fontWeight: 600,
                padding: '0.1rem 0.45rem',
                borderRadius: '4px',
                background: 'var(--primary-light)',
                color: 'var(--primary-color)',
                textTransform: 'capitalize'
              }}>
                {user.role}
              </span>
            </div>
          )}

          <Link to="/" onClick={() => setIsOpen(false)} className={`nav-link ${isActive('/') ? 'active' : ''}`} style={{ display: 'block' }}>
            Home
          </Link>

          {user ? (
            <>
              {user.role === 'client' && (
                <Link to="/client/dashboard" onClick={() => setIsOpen(false)} className={`nav-link ${isActive('/client/dashboard') ? 'active' : ''}`} style={{ display: 'block' }}>
                  Client Panel
                </Link>
              )}
              {user.role === 'freelancer' && (
                <Link to="/freelancer/dashboard" onClick={() => setIsOpen(false)} className={`nav-link ${isActive('/freelancer/dashboard') ? 'active' : ''}`} style={{ display: 'block' }}>
                  Freelancer Panel
                </Link>
              )}
              {user.role === 'admin' && (
                <Link to="/admin/dashboard" onClick={() => setIsOpen(false)} className={`nav-link ${isActive('/admin/dashboard') ? 'active' : ''}`} style={{ display: 'block' }}>
                  Admin Panel
                </Link>
              )}
              {user.role !== 'admin' && (
                <Link to="/messages" onClick={() => setIsOpen(false)} className={`nav-link ${isActive('/messages') ? 'active' : ''}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <MessageSquare size={16} />
                  <span>Messages</span>
                </Link>
              )}

              {/* Mobile Notifications Summary */}
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Bell size={15} color={unreadCount > 0 ? 'var(--primary-color)' : 'currentColor'} />
                    Notifications {unreadCount > 0 ? `(${unreadCount} unread)` : ''}
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      style={{ background: 'none', border: 'none', color: 'var(--primary-color)', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>No notifications yet</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '180px', overflowY: 'auto' }}>
                    {notifications.slice(0, 5).map((notif) => (
                      <div
                        key={notif._id}
                        onClick={() => {
                          setIsOpen(false);
                          handleNotificationClick(notif);
                        }}
                        style={{
                          padding: '0.5rem 0.65rem',
                          borderRadius: 'var(--border-radius-sm)',
                          backgroundColor: notif.isRead ? 'var(--bg-secondary)' : '#f0f9ff',
                          fontSize: '0.82rem',
                          fontWeight: notif.isRead ? 400 : 600,
                          color: 'var(--text-primary)',
                          cursor: 'pointer'
                        }}
                      >
                        {notif.message}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="btn btn-secondary btn-sm"
                style={{ width: '100%', justifyContent: 'center', marginTop: '0.25rem' }}
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <div style={{ display: 'flex', gap: '0.75rem', paddingTop: '0.25rem' }}>
              <Link to="/login" onClick={() => setIsOpen(false)} className="btn btn-secondary btn-sm" style={{ flex: 1 }}>
                Login
              </Link>
              <Link to="/register" onClick={() => setIsOpen(false)} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
