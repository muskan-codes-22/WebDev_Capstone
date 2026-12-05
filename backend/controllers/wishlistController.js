const mongoose = require("mongoose");
const User = require("../models/User");
const Event = require("../models/Event");

/**
 * @desc    Get the logged-in user's saved/wishlisted event IDs
 * @route   GET /api/wishlist
 * @access  Private
 */
const getWishlist = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("savedEvents");
    return res.status(200).json({
      success: true,
      savedEvents: (user?.savedEvents || []).map((id) => id.toString()),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to load saved events.",
      error: error.message,
    });
  }
};

/**
 * @desc    Toggle an event in the logged-in user's saved/wishlist list
 * @route   POST /api/wishlist/:eventId
 * @access  Private
 */
const toggleWishlist = async (req, res) => {
  try {
    const { eventId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID format.",
      });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    const user = await User.findById(req.user._id);
    const alreadySaved = (user.savedEvents || []).some(
      (id) => id.toString() === eventId
    );

    const update = alreadySaved
      ? { $pull: { savedEvents: eventId } }
      : { $addToSet: { savedEvents: eventId } };

    const updatedUser = await User.findByIdAndUpdate(req.user._id, update, {
      returnDocument: "after",
    });

    return res.status(200).json({
      success: true,
      saved: !alreadySaved,
      message: !alreadySaved
        ? "Event saved to your wishlist."
        : "Event removed from your wishlist.",
      savedEvents: (updatedUser.savedEvents || []).map((id) => id.toString()),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update saved events.",
      error: error.message,
    });
  }
};

module.exports = {
  getWishlist,
  toggleWishlist,
};
