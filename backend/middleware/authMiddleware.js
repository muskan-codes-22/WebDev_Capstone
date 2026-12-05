const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Authentication Middleware (protect):
 * Verifies the JWT sent in the Authorization header ("Bearer <token>").
 * If valid, loads the user (excluding password) onto req.user and calls next().
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. No authentication token provided.",
      });
    }

    // Extract token after "Bearer "
    const token = authHeader.split(" ")[1];

    // Verify token signature and expiration using JWT_SECRET
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch fresh user data from MongoDB so deleted users or updated roles are respected
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Not authorized. User no longer exists.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Not authorized. Invalid or expired token.",
    });
  }
};

/**
 * Role-Based Authorization Middleware (authorizeRoles):
 * Restricts route access to specific roles (e.g., "organizer", "admin").
 * Must be placed AFTER protect() so req.user is already available.
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required before checking role permissions.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role '${req.user.role}' is not allowed to perform this action.`,
      });
    }

    next();
  };
};

module.exports = {
  protect,
  authorizeRoles,
};
