const mongoose = require("mongoose");
const Review = require("../models/Review");
const Event = require("../models/Event");
const Booking = require("../models/Booking");

/**
 * @desc    Get all reviews and average rating for an event
 * @route   GET /api/events/:id/reviews
 * @access  Public
 */
const getEventReviews = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID format.",
      });
    }

    const reviews = await Review.find({ event: id })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    const count = reviews.length;
    const averageRating =
      count > 0
        ? Number(
            (
              reviews.reduce((sum, item) => sum + item.rating, 0) / count
            ).toFixed(1)
          )
        : 0;

    return res.status(200).json({
      success: true,
      count,
      averageRating,
      reviews,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to load reviews.",
      error: error.message,
    });
  }
};

/**
 * @desc    Submit a review for a past event (only users with a confirmed booking)
 * @route   POST /api/events/:id/reviews
 * @access  Private
 */
const createEventReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID format.",
      });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be a whole number between 1 and 5.",
      });
    }

    if (!comment || !comment.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please write a review comment.",
      });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    // Rule 1: Event must have already taken place before reviews can be submitted
    if (new Date(event.date) > new Date()) {
      return res.status(400).json({
        success: false,
        message: "Reviews can only be submitted after the event has ended.",
      });
    }

    // Rule 2: User must hold a confirmed booking for this event
    const confirmedBooking = await Booking.findOne({
      user: req.user._id,
      event: id,
      bookingStatus: "confirmed",
    });

    if (!confirmedBooking) {
      return res.status(403).json({
        success: false,
        message:
          "Only attendees with a confirmed booking for this event can leave a review.",
      });
    }

    // Rule 3: One review per user per event
    const existingReview = await Review.findOne({
      user: req.user._id,
      event: id,
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: "You have already submitted a review for this event.",
      });
    }

    const review = await Review.create({
      user: req.user._id,
      event: id,
      rating: numericRating,
      comment: comment.trim(),
    });

    const populatedReview = await Review.findById(review._id).populate(
      "user",
      "name"
    );

    const allReviews = await Review.find({ event: id });
    const averageRating = Number(
      (
        allReviews.reduce((sum, item) => sum + item.rating, 0) /
        allReviews.length
      ).toFixed(1)
    );

    return res.status(201).json({
      success: true,
      message: "Thank you! Your review has been posted.",
      review: populatedReview,
      averageRating,
      count: allReviews.length,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to submit review.",
      error: error.message,
    });
  }
};

module.exports = {
  getEventReviews,
  createEventReview,
};
