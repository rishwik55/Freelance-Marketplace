import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth, BACKEND_URL } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Send, User, MessageSquare, AlertCircle, Wifi, WifiOff, CheckCircle2, Clock, Star, AlertTriangle } from 'lucide-react';

const ChatWindow = ({ orderId, counterpart, compact = false, order = null, readOnly = false }) => {
  const { user, token } = useAuth();
  const { socket, isConnected } = useSocket();
  const isReadOnly = readOnly || user?.role === 'admin';

  const [orderData, setOrderData] = useState(order);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Fetch historical message log via REST API
  const fetchMessages = useCallback(async () => {
    if (!orderId || !token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${BACKEND_URL}/api/messages/order/${orderId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to load conversation history.');
      }
      setMessages(json.messages || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [orderId, token]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    if (order) {
      setOrderData(order);
      return;
    }
    if (!orderId || !token) return;

    let isMounted = true;
    const fetchOrderData = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/orders/${orderId}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const json = await res.json();
          if (isMounted && json.order) {
            setOrderData(json.order);
          }
        }
      } catch {
        // non-fatal
      }
    };
    fetchOrderData();

    return () => {
      isMounted = false;
    };
  }, [orderId, order, token]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Socket.IO Room Lifecycle & Event Listeners
  useEffect(() => {
    if (!socket || !orderId) return;

    socket.emit('join_order_room', { orderId });

    const handleReceiveMessage = (newMessage) => {
      if (newMessage.order?.toString() === orderId.toString() || newMessage.order?._id?.toString() === orderId.toString()) {
        setMessages((prev) => {
          // Prevent duplicate messages
          if (prev.some((m) => m._id === newMessage._id)) return prev;
          return [...prev, newMessage];
        });
      }
    };

    const handleUserTyping = (data) => {
      if (data.orderId === orderId && data.user._id !== user?._id) {
        setIsTyping(true);
      }
    };

    const handleUserStopTyping = (data) => {
      if (data.orderId === orderId && data.user._id !== user?._id) {
        setIsTyping(false);
      }
    };

    socket.on('receive_order_message', handleReceiveMessage);
    socket.on('user_typing', handleUserTyping);
    socket.on('user_stop_typing', handleUserStopTyping);

    return () => {
      socket.emit('leave_order_room', { orderId });
      socket.off('receive_order_message', handleReceiveMessage);
      socket.off('user_typing', handleUserTyping);
      socket.off('user_stop_typing', handleUserStopTyping);
    };
  }, [socket, orderId, user?._id]);

  // Handle Typing Indicator Broadcast
  const handleInputChange = (e) => {
    setInputText(e.target.value);

    if (socket && isConnected && orderId) {
      socket.emit('typing', { orderId });

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('stop_typing', { orderId });
      }, 2000);
    }
  };

  // Send Message with Real-Time & REST Fallback
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || sending) return;

    const messageText = inputText.trim();
    setSending(true);
    setError(null);

    // Stop typing indicator immediately
    if (socket && isConnected) {
      socket.emit('stop_typing', { orderId });
    }

    try {
      if (socket && isConnected) {
        // Real-time Socket.IO emission with server confirmation callback
        socket.emit('send_order_message', { orderId, text: messageText }, (response) => {
          setSending(false);
          if (response && response.status === 'success') {
            setInputText('');
            // Add message if not received via broadcast yet
            setMessages((prev) => {
              if (prev.some((m) => m._id === response.message._id)) return prev;
              return [...prev, response.message];
            });
          } else {
            // Fallback to REST if socket callback returned error
            sendViaRest(messageText);
          }
        });
      } else {
        // Fallback directly to REST API if Socket is disconnected
        await sendViaRest(messageText);
      }
    } catch (err) {
      setError(err.message || 'Failed to send message.');
      setSending(false);
    }
  };

  const sendViaRest = async (messageText) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ orderId, text: messageText })
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to send message via REST.');
      }
      setInputText('');
      setMessages((prev) => {
        if (prev.some((m) => m._id === json.message._id)) return prev;
        return [...prev, json.message];
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: compact ? '450px' : '550px',
      backgroundColor: 'var(--bg-primary)',
      border: '1px solid var(--border-color)',
      borderRadius: 'var(--border-radius-md)',
      overflow: 'hidden'
    }}>
      {/* Chat Header */}
      <div style={{
        padding: '0.875rem 1.25rem',
        backgroundColor: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            backgroundColor: 'var(--primary-light)',
            color: 'var(--primary-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <User size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
              {counterpart?.name || 'Order Discussion'}
            </div>
            {counterpart?.role && (
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                {counterpart.role}
              </span>
            )}
          </div>
        </div>

        {/* Real-time Status Pill */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
          fontSize: '0.75rem',
          padding: '0.2rem 0.5rem',
          borderRadius: '12px',
          backgroundColor: isConnected ? '#f0fdf4' : '#fef2f2',
          color: isConnected ? '#166534' : '#991b1b',
          border: `1px solid ${isConnected ? '#bbf7d0' : '#fecaca'}`
        }}>
          {isConnected ? <Wifi size={12} /> : <WifiOff size={12} />}
          <span>{isConnected ? 'Real-time' : 'REST Mode'}</span>
        </div>
      </div>

      {/* Messages Scrollable Body */}
      <div style={{
        flex: 1,
        padding: '1.25rem',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.85rem'
      }}>
        {/* Milestone Status Notices for Completed and Active Gigs */}
        {orderData?.status === 'completed' && (
          <div style={{
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: 'var(--border-radius-md)',
            padding: '0.85rem 1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.35rem',
            fontSize: '0.85rem',
            color: '#166534',
            marginBottom: '0.5rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700 }}>
                <CheckCircle2 size={16} color="#16a34a" />
                <span>Gig Completed & Escrow Released</span>
              </div>
              <span className="badge badge-completed" style={{ fontSize: '0.65rem' }}>Completed</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#15803d', lineHeight: 1.4 }}>
              The deliverable has been approved and simulated payment {orderData?.amount ? `(₹${Number(orderData.amount).toLocaleString()})` : ''} released to the freelancer.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', color: '#b45309', marginTop: '0.2rem' }}>
              <Star size={12} color="#f59e0b" fill="#f59e0b" />
              <span>Ratings & Reviews are active for this completed gig.</span>
            </div>
          </div>
        )}

        {orderData?.status === 'submitted' && (
          <div style={{
            backgroundColor: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: 'var(--border-radius-md)',
            padding: '0.75rem 1rem',
            fontSize: '0.85rem',
            color: '#1e40af',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '0.5rem'
          }}>
            <Clock size={16} color="#2563eb" />
            <span>
              <strong>Work Deliverable Submitted:</strong> Awaiting client review and approval.
            </span>
          </div>
        )}

        {orderData?.status === 'disputed' && (
          <div style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: 'var(--border-radius-md)',
            padding: '0.75rem 1rem',
            fontSize: '0.85rem',
            color: '#991b1b',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '0.5rem'
          }}>
            <AlertTriangle size={16} color="#dc2626" />
            <span>
              <strong>Dispute In Progress:</strong> This order is currently frozen under administrator review.
            </span>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem', fontSize: '0.9rem' }}>
            Loading conversation history...
          </div>
        ) : error ? (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            backgroundColor: '#fef2f2',
            color: '#991b1b',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--border-radius-md)',
            fontSize: '0.85rem'
          }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        ) : messages.length === 0 ? (
          <div style={{
            textAlign: 'center',
            color: 'var(--text-muted)',
            margin: 'auto',
            padding: '2rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <MessageSquare size={32} color="var(--border-color)" />
            <span style={{ fontSize: '0.9rem' }}>No messages yet. Send a message to start the conversation!</span>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender?._id?.toString() === user?._id?.toString() || msg.sender?.toString() === user?._id?.toString();

            return (
              <div
                key={msg._id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isMe ? 'flex-end' : 'flex-start',
                  maxWidth: '100%'
                }}
              >
                <div style={{
                  fontSize: '0.75rem',
                  color: 'var(--text-muted)',
                  marginBottom: '0.2rem',
                  padding: '0 0.25rem'
                }}>
                  {isMe ? 'You' : msg.sender?.name || 'Counterpart'} · {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div style={{
                  maxWidth: '75%',
                  padding: '0.65rem 0.95rem',
                  borderRadius: isMe ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                  backgroundColor: isMe ? 'var(--primary-color)' : 'var(--bg-secondary)',
                  color: isMe ? '#ffffff' : 'var(--text-primary)',
                  fontSize: '0.9rem',
                  lineHeight: 1.45,
                  wordBreak: 'break-word',
                  border: isMe ? 'none' : '1px solid var(--border-color)'
                }}>
                  {msg.text}
                </div>
              </div>
            );
          })
        )}

        {isTyping && (
          <div style={{
            alignSelf: 'flex-start',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
            fontStyle: 'italic',
            padding: '0.25rem 0.5rem'
          }}>
            {counterpart?.name || 'Counterpart'} is typing...
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Chat Input Bar */}
      {!isReadOnly && (
        <form
          onSubmit={handleSendMessage}
          style={{
            padding: '0.85rem 1.25rem',
            backgroundColor: 'var(--bg-secondary)',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            gap: '0.65rem'
          }}
        >
          <input
            type="text"
            value={inputText}
            onChange={handleInputChange}
            placeholder="Type your message here..."
            className="form-control"
            style={{
              flex: 1,
              padding: '0.65rem 1rem',
              fontSize: '0.9rem',
              borderRadius: 'var(--border-radius-md)'
            }}
            disabled={loading || sending}
          />
          <button
            type="submit"
            className="btn btn-primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.65rem 1.15rem'
            }}
            disabled={loading || sending || !inputText.trim()}
          >
            <Send size={16} />
            <span>{sending ? 'Sending...' : 'Send'}</span>
          </button>
        </form>
      )}
    </div>
  );
};

export default ChatWindow;
