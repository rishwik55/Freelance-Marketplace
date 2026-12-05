import React from 'react';

const Footer = () => {
  return (
    <footer style={{
      backgroundColor: 'var(--bg-primary)',
      borderTop: '1px solid var(--border-color)',
      padding: '1.5rem 0',
      marginTop: 'auto',
      textAlign: 'center',
      fontSize: '0.9rem',
      color: 'var(--text-secondary)'
    }}>
      <div className="container">
        <p>&copy; {new Date().getFullYear()} Freelance Marketplace. All Rights Reserved.</p>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
          Secure project collaboration and milestone escrow management.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
