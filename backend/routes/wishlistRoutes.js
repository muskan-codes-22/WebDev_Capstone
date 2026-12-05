const express = require("express");
const {
  getWishlist,
  toggleWishlist,
} = require("../controllers/wishlistController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Base path: /api/wishlist
router.get("/", protect, getWishlist);
router.post("/:eventId", protect, toggleWishlist);

module.exports = router;
