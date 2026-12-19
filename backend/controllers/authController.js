const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { pickAvatarColor } = require('../utils/avatarColors');
const { isValidEmail } = require('../utils/validators');

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

/**
 * POST /api/auth/signup
 * Registers a new user in the `users` collection and returns a JWT token.
 */
async function signup(req, res, next) {
  try {
    const rawUsername = typeof req.body.username === 'string' ? req.body.username.trim() : '';
    const rawEmail = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!rawUsername || rawUsername.length < 3 || rawUsername.length > 30) {
      return res.status(400).json({
        success: false,
        message: 'Username must be between 3 and 30 characters.',
      });
    }

    if (!/^[a-zA-Z0-9_.-]+$/.test(rawUsername)) {
      return res.status(400).json({
        success: false,
        message: 'Username can only contain letters, numbers, underscores, dots, and hyphens.',
      });
    }

    if (!isValidEmail(rawEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const existingEmail = await User.findOne({ email: rawEmail });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    // Case-insensitive username uniqueness check
    const escapedUsername = rawUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existingUsername = await User.findOne({
      username: { $regex: `^${escapedUsername}$`, $options: 'i' },
    });
    if (existingUsername) {
      return res.status(409).json({
        success: false,
        message: 'That username is already taken. Please choose another.',
      });
    }

    const user = await User.create({
      username: rawUsername,
      email: rawEmail,
      password,
      avatarColor: pickAvatarColor(rawUsername),
    });

    const token = signToken(user._id);

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/auth/login
 * Authenticates an existing user using email and password.
 */
async function login(req, res, next) {
  try {
    const rawEmail = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!rawEmail || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const user = await User.findOne({ email: rawEmail }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = signToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/auth/me
 * Returns the currently logged-in user's profile.
 */
async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user.toPublicJSON(),
  });
}

module.exports = { signup, login, getMe };
