import { Request, Response } from 'express';
import User from '../models/User';
import { AuthRequest } from '../types';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { sendSuccess, sendError, sendCreated } from '../utils/response';
import logger from '../utils/logger';

// POST /api/auth/register
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      sendError(res, 'Name, email, and password are required', 400);
      return;
    }

    if (password.length < 8) {
      sendError(res, 'Password must be at least 8 characters', 400);
      return;
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      sendError(res, 'Email already registered', 409);
      return;
    }

    const user = await User.create({ name, email, password });

    const payload = { userId: user._id.toString(), email: user.email, role: user.role };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    logger.info(`New user registered: ${user.email}`);

    sendCreated(res, {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        stylePreferences: user.stylePreferences,
        budgetRange: user.budgetRange,
      },
      accessToken,
      refreshToken,
    }, 'Account created successfully');
  } catch (error) {
    logger.error(`Register error: ${error}`);
    sendError(res, 'Failed to create account', 500, String(error));
  }
};

// POST /api/auth/login
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      sendError(res, 'Email and password are required', 400);
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      sendError(res, 'Invalid email or password', 401);
      return;
    }

    if (!user.isActive) {
      sendError(res, 'Account has been deactivated. Please contact support.', 403);
      return;
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const payload = { userId: user._id.toString(), email: user.email, role: user.role };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    logger.info(`User logged in: ${user.email}`);

    sendSuccess(res, {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        stylePreferences: user.stylePreferences,
        budgetRange: user.budgetRange,
      },
      accessToken,
      refreshToken,
    }, 'Login successful');
  } catch (error) {
    logger.error(`Login error: ${error}`);
    sendError(res, 'Login failed', 500, String(error));
  }
};

// POST /api/auth/refresh
export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      sendError(res, 'Refresh token required', 400);
      return;
    }

    const decoded = verifyRefreshToken(token);
    const user = await User.findById(decoded.userId);

    if (!user || !user.isActive) {
      sendError(res, 'User not found or inactive', 401);
      return;
    }

    const payload = { userId: user._id.toString(), email: user.email, role: user.role };
    const newAccessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken(payload);

    sendSuccess(res, { accessToken: newAccessToken, refreshToken: newRefreshToken }, 'Token refreshed');
  } catch (error) {
    sendError(res, 'Invalid or expired refresh token', 401, String(error));
  }
};

// GET /api/auth/me
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user?.userId)
      .populate('savedLooks', 'title imageUrl celebrity occasion')
      .populate('wishlist', 'name brand imageUrl prices');

    if (!user) {
      sendError(res, 'User not found', 404);
      return;
    }

    sendSuccess(res, { user }, 'Profile retrieved');
  } catch (error) {
    logger.error(`GetMe error: ${error}`);
    sendError(res, 'Failed to get profile', 500, String(error));
  }
};

// PUT /api/auth/update-profile
export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, stylePreferences, budgetRange } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user?.userId,
      {
        ...(name && { name }),
        ...(stylePreferences && { stylePreferences }),
        ...(budgetRange && { budgetRange }),
      },
      { new: true, runValidators: true }
    );

    if (!user) {
      sendError(res, 'User not found', 404);
      return;
    }

    sendSuccess(res, { user }, 'Profile updated');
  } catch (error) {
    logger.error(`Update profile error: ${error}`);
    sendError(res, 'Failed to update profile', 500, String(error));
  }
};

// PUT /api/auth/change-password
export const changePassword = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      sendError(res, 'Current and new password are required', 400);
      return;
    }

    if (newPassword.length < 8) {
      sendError(res, 'New password must be at least 8 characters', 400);
      return;
    }

    const user = await User.findById(req.user?.userId).select('+password');
    if (!user) {
      sendError(res, 'User not found', 404);
      return;
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      sendError(res, 'Current password is incorrect', 401);
      return;
    }

    user.password = newPassword;
    await user.save();

    sendSuccess(res, null, 'Password changed successfully');
  } catch (error) {
    logger.error(`Change password error: ${error}`);
    sendError(res, 'Failed to change password', 500, String(error));
  }
};
