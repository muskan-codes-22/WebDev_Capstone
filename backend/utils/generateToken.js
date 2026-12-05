const jwt = require("jsonwebtoken");

/**
 * Generates a signed JSON Web Token (JWT) for an authenticated user.
 * The payload stores the user's MongoDB ID and role so protected routes
 * can identify who is making the request and what permissions they have.
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );
};

module.exports = generateToken;
