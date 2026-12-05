import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import ChatWindow from '../../components/Chat/ChatWindow';
import { MessageSquare, Briefcase, AlertCircle } from 'lucide-react';

const ChatPage = () => {
  const { token, user } = useAuth();
  const { socket } = useSocket();
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const refreshTimerRef = useRef(null);

  const fetchConversations = useCallback(async ({ silent = false } = {}) => {
    if (!token) return;
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await fetch(`${BACKEND_URL}/api/messages/conversations`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to load conversations.');
      }

      const nextConversations = json.conversations || [];
      setConversations(nextConversations);

      // Preserve currently selected conversation across refreshes; auto-select first on initial load
      setSelectedConversation((prevSelected) => {
        if (nextConversations.length === 0) return null;
        if (!prevSelected) return nextConversations[0];
        const matchingConv = nextConversations.find(
          (c) => c.order?._id === prevSelected.order?._id
        );
        return matchingConv || nextConversations[0];
      });
    } catch (err) {
      if (!silent) {
        setError(err.message);
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [token]);

  useEffect(() => {
    fetchConversations({ silent: false });
  }, [fetchConversations]);

  useEffect(() => {
    if (!socket) return;

    const handleLiveUpdate = () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
      refreshTimerRef.current = setTimeout(() => {
        fetchConversations({ silent: true });
      }, 100);
    };

    socket.on('receive_order_message', handleLiveUpdate);
    socket.on('new_message_alert', handleLiveUpdate);
    socket.on('new_notification', handleLiveUpdate);

    return () => {
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
      }
      socket.off('receive_order_message', handleLiveUpdate);
      socket.off('new_message_alert', handleLiveUpdate);
      socket.off('new_notification', handleLiveUpdate);
    };
  }, [socket, fetchConversations]);

  return (
    <div className="container" style={{ maxWidth: '1100px', margin: '2rem auto' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
          Messages & Workspace Discussions
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Communicate in real time with your project counterparts across active and completed orders.
        </p>
      </div>

      {error && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          backgroundColor: '#fef2f2',
          color: '#991b1b',
          padding: '0.75rem 1rem',
          borderRadius: 'var(--border-radius-md)',
          marginBottom: '1.5rem',
          fontSize: '0.9rem'
        }}>
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
          Loading your message threads...
        </div>
      ) : conversations.length === 0 ? (
        <div className="card" style={{ padding: '3.5rem 2rem', textAlign: 'center' }}>
          <MessageSquare size={48} color="var(--primary-color)" style={{ margin: '0 auto 1rem auto' }} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem' }}>No Active Conversations</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '480px', margin: '0 auto' }}>
            Conversations are automatically initialized when you enter into an active Order Agreement. Start a project or submit a proposal to collaborate!
          </p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: '320px 1fr',
          gap: '1.5rem',
          alignItems: 'flex-start'
        }} className="chat-page-grid">
          {/* Left Panel: Conversation Threads */}
          <div className="card" style={{ padding: '1rem', maxHeight: '550px', overflowY: 'auto' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.75rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-color)' }}>
              Active Order Threads ({conversations.length})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {conversations.map((conv) => {
                const isSelected = selectedConversation?.order?._id === conv.order?._id;

                return (
                  <div
                    key={conv.order?._id}
                    onClick={() => setSelectedConversation(conv)}
                    style={{
                      padding: '0.75rem 0.85rem',
                      borderRadius: 'var(--border-radius-md)',
                      backgroundColor: isSelected ? 'var(--primary-light)' : 'transparent',
                      border: isSelected ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.9rem', color: isSelected ? 'var(--primary-color)' : 'var(--text-primary)' }}>
                        {conv.counterpart?.name || 'Counterpart'}
                      </span>
                      <span className={`badge ${conv.order?.status === 'completed' ? 'badge-completed' : conv.order?.status === 'disputed' ? 'badge-danger' : 'badge-active'}`} style={{ fontSize: '0.65rem', textTransform: 'capitalize' }}>
                        {conv.order?.status}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.3rem', marginBottom: '0.35rem' }}>
                      <Briefcase size={12} />
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {conv.order?.project?.title || 'Order Contract'}
                      </span>
                    </div>

                    {conv.latestMessage && (
                      <p style={{
                        fontSize: '0.75rem',
                        color: 'var(--text-muted)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        margin: 0
                      }}>
                        {conv.latestMessage.sender?._id === user?._id ? 'You: ' : ''}{conv.latestMessage.text}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Panel: Active Chat Window */}
          <div>
            {selectedConversation ? (
              <ChatWindow
                orderId={selectedConversation.order?._id}
                order={selectedConversation.order}
                counterpart={selectedConversation.counterpart}
              />
            ) : (
              <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                Select a conversation thread to view messages.
              </div>
            )}
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 768px) {
          .chat-page-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ChatPage;
