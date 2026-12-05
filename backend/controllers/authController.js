const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const REFRESH_COOKIE_NAME = 'refreshToken';

const getRefreshSecret = () => process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;

const generateAccessToken = (userId, role) => {
  return jwt.sign(
    { userId, role, type: 'access' },
    process.env.JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
};

const generateRefreshToken = (userId, role) => {
  return jwt.sign(
    { userId, role, type: 'refresh', jti: crypto.randomUUID() },
    getRefreshSecret(),
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );
};

const hashToken = (token) => {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
};

const parseCookies = (cookieHeader = '') => {
  if (!cookieHeader || typeof cookieHeader !== 'string') return {};
  return cookieHeader.split(';').reduce((acc, part) => {
    const separatorIdx = part.indexOf('=');
    if (separatorIdx === -1) return acc;
    const key = part.slice(0, separatorIdx).trim();
    const rawVal = part.slice(separatorIdx + 1).trim();
    if (!key) return acc;
    try {
      acc[key] = decodeURIComponent(rawVal);
    } catch {
      acc[key] = rawVal;
    }
    return acc;
  }, {});
};

const getClearCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/api/auth'
});

const getRefreshCookieOptions = () => ({
  ...getClearCookieOptions(),
  maxAge: REFRESH_TOKEN_TTL_MS
});

const issueSessionTokens = async (user, res) => {
  const accessToken = generateAccessToken(user._id, user.role);
  const refreshToken = generateRefreshToken(user._id, user.role);
  const refreshTokenHash = hashToken(refreshToken);
  const refreshTokenExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  await User.findByIdAndUpdate(user._id, {
    $set: { refreshTokenHash, refreshTokenExpiresAt }
  });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  return accessToken;
};

/**
 * Register a new Client or Freelancer user
 */
const register = async (req, res) => {
  try {
    const { name, email, password, confirmPassword, role } = req.body;

    // 1. Validate fields present
    if (!name || !email || !password || !confirmPassword || !role) {
      return res.status(400).json({ 
        status: 'error',
        message: 'All fields are required' 
      });
    }

    // 2. Sanitize inputs and enforce string types to prevent NoSQL injection
    const sanitizedName = String(name).trim();
    const sanitizedEmail = String(email).trim().toLowerCase();
    const sanitizedPassword = String(password);
    const sanitizedConfirmPassword = String(confirmPassword);
    const sanitizedRole = String(role).trim().toLowerCase();

    // 3. Validate password confirmation
    if (sanitizedPassword !== sanitizedConfirmPassword) {
      return res.status(400).json({ 
        status: 'error',
        message: 'Passwords do not match' 
      });
    }

    // 4. Validate password length
    if (sanitizedPassword.length < 6) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 6 characters long'
      });
    }

    // 5. Restrict role to client or freelancer (block admin signups)
    if (!['client', 'freelancer'].includes(sanitizedRole)) {
      return res.status(400).json({ 
        status: 'error',
        message: 'Invalid role selection. Public registration only allows client or freelancer.' 
      });
    }

    // 6. Check for duplicate email
    const existingUser = await User.findOne({ email: sanitizedEmail });
    if (existingUser) {
      return res.status(400).json({ 
        status: 'error',
        message: 'An account with this email address already exists' 
      });
    }

    // 7. Create user
    const user = new User({
      name: sanitizedName,
      email: sanitizedEmail,
      password: sanitizedPassword,
      role: sanitizedRole
    });

    await user.save();

    // 8. Generate access + refresh tokens for auto-login
    const token = await issueSessionTokens(user, res);

    return res.status(201).json({
      status: 'success',
      message: 'Registration successful',
      token,
      user
    });

  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ 
      status: 'error',
      message: error.message || 'An error occurred during registration' 
    });
  }
};

/**
 * Log in a user (Client, Freelancer, or Admin)
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validate fields present
    if (!email || !password) {
      return res.status(400).json({ 
        status: 'error',
        message: 'Email and password are required' 
      });
    }

    // 2. Sanitize to prevent NoSQL injection
    const sanitizedEmail = String(email).trim().toLowerCase();
    const sanitizedPassword = String(password);

    // 3. Find user
    const user = await User.findOne({ email: sanitizedEmail });
    if (!user) {
      // Use general message for security
      return res.status(401).json({ 
        status: 'error',
        message: 'Invalid email or password' 
      });
    }

    // 4. Verify password
    const isMatch = await user.comparePassword(sanitizedPassword);
    if (!isMatch) {
      return res.status(401).json({ 
        status: 'error',
        message: 'Invalid email or password' 
      });
    }

    // 5. Generate access + refresh tokens
    const token = await issueSessionTokens(user, res);

    return res.status(200).json({
      status: 'success',
      message: 'Login successful',
      token,
      user
    });

  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ 
      status: 'error',
      message: 'An error occurred during login' 
    });
  }
};

/**
 * Get current authenticated user profile details
 */
const getMe = async (req, res) => {
  try {
    // req.user is loaded by verifyToken middleware
    return res.status(200).json({
      status: 'success',
      user: req.user
    });
  } catch (error) {
    console.error('getMe error:', error);
    return res.status(500).json({ 
      status: 'error',
      message: 'An error occurred while fetching user profile' 
    });
  }
};

/**
 * Rotate refresh token and issue a new short-lived access token
 */
const refresh = async (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const incomingToken = cookies[REFRESH_COOKIE_NAME];

  if (!incomingToken) {
    res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
    return res.status(401).json({
      status: 'error',
      message: 'Refresh token missing'
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(incomingToken, getRefreshSecret());
  } catch (error) {
    res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
    return res.status(401).json({
      status: 'error',
      message: 'Invalid or expired refresh token'
    });
  }

  if (!decoded || decoded.type !== 'refresh' || !decoded.userId) {
    res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
    return res.status(401).json({
      status: 'error',
      message: 'Invalid refresh token payload'
    });
  }

  try {
    const existingUser = await User.findById(decoded.userId)
      .select('+refreshTokenHash +refreshTokenExpiresAt');

    if (!existingUser) {
      res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
      return res.status(401).json({
        status: 'error',
        message: 'User no longer exists'
      });
    }

    const incomingHash = hashToken(incomingToken);
    const isExpired = !existingUser.refreshTokenExpiresAt ||
      existingUser.refreshTokenExpiresAt.getTime() <= Date.now();

    if (!existingUser.refreshTokenHash || existingUser.refreshTokenHash !== incomingHash || isExpired) {
      // Revoke any active refresh session if an invalid or already-rotated token was replayed
      await User.findByIdAndUpdate(existingUser._id, {
        $set: { refreshTokenHash: null, refreshTokenExpiresAt: null }
      });
      res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
      return res.status(401).json({
        status: 'error',
        message: 'Refresh token revoked or expired'
      });
    }

    const newAccessToken = generateAccessToken(existingUser._id, existingUser.role);
    const newRefreshToken = generateRefreshToken(existingUser._id, existingUser.role);
    const nextHash = hashToken(newRefreshToken);
    const nextExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

    const rotatedUser = await User.findOneAndUpdate(
      {
        _id: existingUser._id,
        refreshTokenHash: incomingHash,
        refreshTokenExpiresAt: { $gt: new Date() }
      },
      {
        $set: {
          refreshTokenHash: nextHash,
          refreshTokenExpiresAt: nextExpiresAt
        }
      },
      { new: true }
    );

    if (!rotatedUser) {
      await User.findByIdAndUpdate(existingUser._id, {
        $set: { refreshTokenHash: null, refreshTokenExpiresAt: null }
      });
      res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
      return res.status(401).json({
        status: 'error',
        message: 'Refresh token already rotated'
      });
    }

    res.cookie(REFRESH_COOKIE_NAME, newRefreshToken, getRefreshCookieOptions());

    return res.status(200).json({
      status: 'success',
      token: newAccessToken,
      user: rotatedUser
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'An error occurred while refreshing session'
    });
  }
};

/**
 * Logout user, invalidate stored refresh token, and clear cookie
 */
const logout = async (req, res) => {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const incomingRefreshToken = cookies[REFRESH_COOKIE_NAME];

    if (incomingRefreshToken) {
      try {
        const decoded = jwt.verify(incomingRefreshToken, getRefreshSecret(), {
          ignoreExpiration: true
        });
        if (decoded && decoded.userId) {
          await User.findOneAndUpdate(
            { _id: decoded.userId, refreshTokenHash: hashToken(incomingRefreshToken) },
            { $set: { refreshTokenHash: null, refreshTokenExpiresAt: null } }
          );
        }
      } catch {
        // Ignore malformed token on logout, cookie still cleared
      }
    } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      const accessToken = req.headers.authorization.split(' ')[1];
      if (accessToken) {
        try {
          const decoded = jwt.verify(accessToken, process.env.JWT_SECRET, {
            ignoreExpiration: true
          });
          if (decoded && decoded.userId) {
            await User.findByIdAndUpdate(decoded.userId, {
              $set: { refreshTokenHash: null, refreshTokenExpiresAt: null }
            });
          }
        } catch {
          // Ignore invalid access token on logout
        }
      }
    }

    res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
    return res.status(200).json({
      status: 'success',
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.clearCookie(REFRESH_COOKIE_NAME, getClearCookieOptions());
    return res.status(500).json({
      status: 'error',
      message: 'An error occurred during logout'
    });
  }
};

module.exports = {
  register,
  login,
  getMe,
  refresh,
  logout
};
