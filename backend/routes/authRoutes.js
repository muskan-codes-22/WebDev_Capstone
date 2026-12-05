const express = require("express");
const {
  registerUser,
  loginUser,
  getCurrentUser,
  githubLogin,
  githubCallback,
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Base path: /api/auth
router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", protect, getCurrentUser);

// GitHub OAuth routes
router.get("/github", githubLogin);
router.get("/github/callback", githubCallback);

module.exports = router;
