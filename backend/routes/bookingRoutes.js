const express = require("express");
const {
  validateCoupon,
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getEventAttendees,
} = require("../controllers/bookingController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// Base path: /api/bookings
router.post("/validate-coupon", protect, validateCoupon);
router.post("/", protect, createBooking);
router.get("/my", protect, getMyBookings);
router.get(
  "/event/:eventId",
  protect,
  authorizeRoles("organizer", "admin"),
  getEventAttendees
);
router.get("/:id", protect, getBookingById);
router.patch("/:id/cancel", protect, cancelBooking);

module.exports = router;
