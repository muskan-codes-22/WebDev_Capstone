const mongoose = require("mongoose");
const Event = require("../models/Event");
const Booking = require("../models/Booking");
const Review = require("../models/Review");

/**
 * Escapes special regex characters so user search text cannot break RegExp.
 */
const escapeRegex = (text) => {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

/**
 * @desc    Get all events with optional search and category filter
 * @route   GET /api/events?search=...&category=...
 * @access  Public
 */
const getAllEvents = async (req, res) => {
  try {
    const { search, category, organizer, minPrice, maxPrice, dateRange } =
      req.query;
    const filter = {};

    if (category && category !== "All") {
      filter.category = category;
    }

    if (organizer && mongoose.Types.ObjectId.isValid(organizer)) {
      filter.organizer = organizer;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter = {};
      if (minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
        priceFilter.$gte = Math.max(0, Number(minPrice));
      }
      if (maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
        priceFilter.$lte = Math.max(0, Number(maxPrice));
      }
      if (Object.keys(priceFilter).length > 0) {
        filter.price = priceFilter;
      }
    }

    if (dateRange) {
      const now = new Date();
      if (dateRange === "upcoming") {
        filter.date = { $gte: now };
      } else if (dateRange === "week") {
        filter.date = {
          $gte: now,
          $lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        };
      } else if (dateRange === "month") {
        filter.date = {
          $gte: now,
          $lte: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        };
      }
    }

    if (search && search.trim()) {
      const safePattern = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [
        { title: safePattern },
        { description: safePattern },
        { venue: safePattern },
      ];
    }

    const events = await Event.find(filter)
      .populate("organizer", "name email")
      .sort({ date: 1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch events.",
      error: error.message,
    });
  }
};

/**
 * @desc    Get events created by the logged-in organizer
 * @route   GET /api/events/organizer/my
 * @access  Private (Organizer / Admin)
 */
const getOrganizerEvents = async (req, res) => {
  try {
    const events = await Event.find({ organizer: req.user._id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch your events.",
      error: error.message,
    });
  }
};

/**
 * @desc    Get single event details by ID
 * @route   GET /api/events/:id
 * @access  Public
 */
const getEventById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID format.",
      });
    }

    const event = await Event.findById(id)
      .populate("organizer", "name email")
      .populate("waitlist", "name email");

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    const organizerEventCount = event.organizer
      ? await Event.countDocuments({ organizer: event.organizer._id })
      : 0;

    return res.status(200).json({
      success: true,
      event,
      organizerEventCount,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch event details.",
      error: error.message,
    });
  }
};

/**
 * @desc    Create a new event
 * @route   POST /api/events
 * @access  Private (Organizer / Admin)
 */
const createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      date,
      venue,
      price,
      totalTickets,
      imageUrl,
    } = req.body;

    if (
      !title ||
      !description ||
      !category ||
      !date ||
      !venue ||
      price === undefined ||
      totalTickets === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all required event fields.",
      });
    }

    const numericPrice = Number(price);
    const numericTotalTickets = Number(totalTickets);

    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      return res.status(400).json({
        success: false,
        message: "Ticket price must be 0 or greater.",
      });
    }

    if (!Number.isInteger(numericTotalTickets) || numericTotalTickets < 1) {
      return res.status(400).json({
        success: false,
        message: "Total tickets must be a whole number of at least 1.",
      });
    }

    const event = await Event.create({
      title: title.trim(),
      description: description.trim(),
      category,
      date,
      venue: venue.trim(),
      price: numericPrice,
      totalTickets: numericTotalTickets,
      // When a new event is created, all tickets are initially available
      availableTickets: numericTotalTickets,
      organizer: req.user._id,
      imageUrl: imageUrl ? imageUrl.trim() : "",
    });

    return res.status(201).json({
      success: true,
      message: "Event created successfully.",
      event,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to create event.",
    });
  }
};

/**
 * @desc    Update an event (only event owner or admin)
 * @route   PUT /api/events/:id
 * @access  Private (Organizer / Admin)
 */
const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID format.",
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    // Ownership check: organizers can only edit their own events
    const isOwner = event.organizer.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. You can only edit your own events.",
      });
    }

    const {
      title,
      description,
      category,
      date,
      venue,
      price,
      totalTickets,
      imageUrl,
    } = req.body;

    if (title !== undefined) event.title = title.trim();
    if (description !== undefined) event.description = description.trim();
    if (category !== undefined) event.category = category;
    if (date !== undefined) event.date = date;
    if (venue !== undefined) event.venue = venue.trim();
    if (imageUrl !== undefined) event.imageUrl = imageUrl.trim();

    if (price !== undefined) {
      const numericPrice = Number(price);
      if (Number.isNaN(numericPrice) || numericPrice < 0) {
        return res.status(400).json({
          success: false,
          message: "Ticket price must be 0 or greater.",
        });
      }
      event.price = numericPrice;
    }

    // Keep availableTickets consistent with tickets that were already booked
    if (totalTickets !== undefined) {
      const numericTotal = Number(totalTickets);
      if (!Number.isInteger(numericTotal) || numericTotal < 1) {
        return res.status(400).json({
          success: false,
          message: "Total tickets must be a whole number of at least 1.",
        });
      }

      const bookedCount = event.totalTickets - event.availableTickets;
      if (numericTotal < bookedCount) {
        return res.status(400).json({
          success: false,
          message: `Cannot reduce total tickets below already booked count (${bookedCount}).`,
        });
      }

      event.totalTickets = numericTotal;
      event.availableTickets = numericTotal - bookedCount;
    }

    const updatedEvent = await event.save();

    return res.status(200).json({
      success: true,
      message: "Event updated successfully.",
      event: updatedEvent,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to update event.",
    });
  }
};

/**
 * @desc    Delete an event (only event owner or admin)
 * @route   DELETE /api/events/:id
 * @access  Private (Organizer / Admin)
 */
const deleteEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID format.",
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    const isOwner = event.organizer.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. You can only delete your own events.",
      });
    }

    // Clean up bookings and reviews linked to this deleted event
    await Booking.deleteMany({ event: event._id });
    await Review.deleteMany({ event: event._id });
    await event.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete event.",
      error: error.message,
    });
  }
};

/**
 * @desc    Join the waitlist for a sold-out event
 * @route   POST /api/events/:id/waitlist
 * @access  Private
 */
const joinWaitlist = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID format.",
      });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    if (event.availableTickets > 0) {
      return res.status(400).json({
        success: false,
        message:
          "Tickets are still available for this event. You can book directly.",
      });
    }

    const alreadyWaitlisted = event.waitlist.some(
      (userId) => userId.toString() === req.user._id.toString()
    );

    if (alreadyWaitlisted) {
      return res.status(400).json({
        success: false,
        message: "You are already on the waitlist for this event.",
      });
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      id,
      { $addToSet: { waitlist: req.user._id } },
      { returnDocument: "after" }
    );

    return res.status(200).json({
      success: true,
      message: "Added to the event waitlist successfully.",
      waitlistCount: updatedEvent.waitlist.length,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to join waitlist.",
      error: error.message,
    });
  }
};

/**
 * @desc    Leave the waitlist for an event
 * @route   DELETE /api/events/:id/waitlist
 * @access  Private
 */
const leaveWaitlist = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID format.",
      });
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      id,
      { $pull: { waitlist: req.user._id } },
      { returnDocument: "after" }
    );

    if (!updatedEvent) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Removed from the event waitlist.",
      waitlistCount: updatedEvent.waitlist.length,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to leave waitlist.",
      error: error.message,
    });
  }
};

/**
 * @desc    Get up to 4 similar events in the same category (excluding current event)
 * @route   GET /api/events/:id/similar
 * @access  Public
 */
const getSimilarEvents = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID format.",
      });
    }

    const currentEvent = await Event.findById(id);
    if (!currentEvent) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    const similarEvents = await Event.find({
      _id: { $ne: currentEvent._id },
      category: currentEvent.category,
    })
      .populate("organizer", "name email")
      .sort({ date: 1 })
      .limit(4);

    return res.status(200).json({
      success: true,
      count: similarEvents.length,
      events: similarEvents,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch similar events.",
      error: error.message,
    });
  }
};

module.exports = {
  getAllEvents,
  getOrganizerEvents,
  getEventById,
  getSimilarEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  joinWaitlist,
  leaveWaitlist,
};
