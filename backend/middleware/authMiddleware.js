const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Middleware to authenticate requests using JWT
 */
const verifyToken = async (req, res, next) => {
  let token;

  // Read Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ 
      status: 'error',
      message: 'Access denied: No token provided' 
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type === 'refresh') {
      return res.status(401).json({
        status: 'error',
        message: 'Access denied: Invalid token type'
      });
    }
    
    // Load current user, excluding password (redundant due to schema toJSON but safe)
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({ 
        status: 'error',
        message: 'Access denied: User does not exist' 
      });
    }

    // Attach user to request object
    req.user = user;
    next();
  } catch (error) {
    console.error('JWT Verification Error:', error.message);
    return res.status(401).json({ 
      status: 'error',
      message: 'Access denied: Invalid or expired token' 
    });
  }
};

/**
 * Middleware to authorize requests based on user roles
 * @param {Array<string>} allowedRoles - Roles allowed to access the route
 */
const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        status: 'error',
        message: 'Unauthorized: Authentication required' 
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        status: 'error',
        message: `Forbidden: Access restricted to roles: [${allowedRoles.join(', ')}]` 
      });
    }

    next();
  };
};

module.exports = {
  verifyToken,
  requireRole
};
