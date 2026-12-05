const express = require("express");
const {
  getAllEvents,
  getOrganizerEvents,
  getEventById,
  getSimilarEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  joinWaitlist,
  leaveWaitlist,
} = require("../controllers/eventController");
const {
  getEventReviews,
  createEventReview,
} = require("../controllers/reviewController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// Base path: /api/events
router.get("/", getAllEvents);

// Place /organizer/my BEFORE /:id so Express doesn't treat "organizer" as an event ID
router.get(
  "/organizer/my",
  protect,
  authorizeRoles("organizer", "admin"),
  getOrganizerEvents
);

router.get("/:id", getEventById);
router.get("/:id/similar", getSimilarEvents);

// Event reviews
router.get("/:id/reviews", getEventReviews);
router.post("/:id/reviews", protect, createEventReview);

// Waitlist routes for sold-out events
router.post("/:id/waitlist", protect, joinWaitlist);
router.delete("/:id/waitlist", protect, leaveWaitlist);

// Organizer & Admin routes for creating, updating, and deleting events
router.post("/", protect, authorizeRoles("organizer", "admin"), createEvent);
router.put("/:id", protect, authorizeRoles("organizer", "admin"), updateEvent);
router.delete(
  "/:id",
  protect,
  authorizeRoles("organizer", "admin"),
  deleteEvent
);

module.exports = router;
