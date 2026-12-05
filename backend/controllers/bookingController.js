const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Event = require("../models/Event");
const generateTicketCode = require("../utils/generateTicketCode");
const { sendBookingConfirmationEmail } = require("../utils/sendEmail");
const eventBus = require("../utils/eventEmitter");

// Supported promo coupons (checked securely on the backend)
const COUPONS = {
  EASE10: { type: "percent", value: 10, label: "10% off" },
  WELCOME50: { type: "flat", value: 50, label: "Rs. 50 off" },
  CAMPUS20: { type: "percent", value: 20, label: "20% student discount" },
};

const calculateCouponDiscount = (code, subtotal) => {
  if (!code || subtotal <= 0) return { valid: false, discount: 0, label: "" };
  const normalized = code.trim().toUpperCase();
  const coupon = COUPONS[normalized];
  if (!coupon) return { valid: false, discount: 0, label: "" };

  const discount =
    coupon.type === "percent"
      ? Math.round((subtotal * coupon.value) / 100)
      : Math.min(coupon.value, subtotal);

  return { valid: true, code: normalized, discount, label: coupon.label };
};

/**
 * @desc    Validate a booking promo coupon
 * @route   POST /api/bookings/validate-coupon
 * @access  Private
 */
const validateCoupon = async (req, res) => {
  const { code, subtotal } = req.body;
  const numericSubtotal = Number(subtotal) || 0;

  if (!code || !code.trim()) {
    return res.status(400).json({
      success: false,
      message: "Please enter a coupon code.",
    });
  }

  const result = calculateCouponDiscount(code, numericSubtotal);
  if (!result.valid) {
    return res.status(400).json({
      success: false,
      message: "Invalid coupon code. Try EASE10 or WELCOME50.",
    });
  }

  return res.status(200).json({
    success: true,
    code: result.code,
    discount: result.discount,
    label: result.label,
    message: `Coupon ${result.code} applied (${result.label}).`,
  });
};

/**
 * @desc    Book tickets for an event (with atomic availability check)
 * @route   POST /api/bookings
 * @access  Private
 */
const createBooking = async (req, res) => {
  try {
    const { eventId, quantity, couponCode } = req.body;

    if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Valid eventId is required.",
      });
    }

    const numericQty = Number(quantity);
    if (!Number.isInteger(numericQty) || numericQty < 1) {
      return res.status(400).json({
        success: false,
        message: "Ticket quantity must be a whole number of at least 1.",
      });
    }

    if (numericQty > 6) {
      return res.status(400).json({
        success: false,
        message: "Maximum 6 tickets allowed per booking.",
      });
    }

    // Verify the event exists first so we can give clear feedback
    const existingEvent = await Event.findById(eventId);
    if (!existingEvent) {
      return res.status(404).json({
        success: false,
        message: "Event not found.",
      });
    }

    if (new Date(existingEvent.date) < new Date()) {
      return res.status(400).json({
        success: false,
        message: "Booking is closed because this event has already ended.",
      });
    }

    if (existingEvent.availableTickets === 0) {
      return res.status(400).json({
        success: false,
        message: "This event is sold out. You can join the waitlist.",
      });
    }

    if (existingEvent.availableTickets < numericQty) {
      return res.status(400).json({
        success: false,
        message: `Only ${existingEvent.availableTickets} ticket(s) remaining.`,
      });
    }

    // Atomically decrement availableTickets only if enough tickets remain.
    // This prevents overbooking if two users submit bookings at the exact same time.
    const updatedEvent = await Event.findOneAndUpdate(
      { _id: eventId, availableTickets: { $gte: numericQty } },
      { $inc: { availableTickets: -numericQty } },
      { returnDocument: "after" }
    );

    if (!updatedEvent) {
      return res.status(400).json({
        success: false,
        message: "Not enough tickets available. Please try a smaller quantity.",
      });
    }

    // Calculate subtotal, platform fee (5% on paid tickets), and coupon discount on the server
    const subtotal = updatedEvent.price * numericQty;
    const platformFee = subtotal > 0 ? Math.round(subtotal * 0.05) : 0;
    const couponResult = calculateCouponDiscount(couponCode, subtotal);
    const totalAmount = Math.max(0, subtotal + platformFee - couponResult.discount);
    const ticketCode = generateTicketCode();

    let booking;
    try {
      booking = await Booking.create({
        user: req.user._id,
        event: eventId,
        quantity: numericQty,
        totalAmount,
        bookingStatus: "confirmed",
        ticketCode,
      });
    } catch (createError) {
      // Roll back the decremented tickets if saving the booking fails
      await Event.findByIdAndUpdate(eventId, {
        $inc: { availableTickets: numericQty },
      });
      throw createError;
    }

    // Remove the user from the event's waitlist if they were on it
    await Event.findByIdAndUpdate(eventId, {
      $pull: { waitlist: req.user._id },
    });

    const populatedBooking = await Booking.findById(booking._id)
      .populate(
        "event",
        "title category date venue price availableTickets organizer imageUrl"
      )
      .populate("user", "name email");

    // Emit internal event so Socket.IO notifies the organizer & updates live ticket counts
    eventBus.emit("booking:created", {
      eventId: updatedEvent._id.toString(),
      eventTitle: updatedEvent.title,
      availableTickets: updatedEvent.availableTickets,
      organizerId: updatedEvent.organizer.toString(),
      attendeeName: populatedBooking.user.name,
      quantity: numericQty,
    });

    // Send booking confirmation email via Nodemailer
    const emailResult = await sendBookingConfirmationEmail(populatedBooking);

    return res.status(201).json({
      success: true,
      message: "Tickets booked successfully!",
      booking: populatedBooking,
      updatedAvailableTickets: updatedEvent.availableTickets,
      emailPreviewUrl: emailResult.previewUrl || null,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create booking.",
      error: error.message,
    });
  }
};

/**
 * @desc    Get all bookings for the logged-in user
 * @route   GET /api/bookings/my
 * @access  Private
 */
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate("event", "title category date venue price availableTickets")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch booking history.",
      error: error.message,
    });
  }
};

/**
 * @desc    Get a single booking by ID (for booking confirmation view)
 * @route   GET /api/bookings/:id
 * @access  Private
 */
const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID format.",
      });
    }

    const booking = await Booking.findById(id)
      .populate("event", "title category date venue price organizer imageUrl")
      .populate("user", "name email");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    const isBookingOwner =
      booking.user._id.toString() === req.user._id.toString();
    const isEventOrganizer =
      booking.event?.organizer?.toString() === req.user._id.toString();

    if (!isBookingOwner && !isEventOrganizer && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. You cannot view this booking.",
      });
    }

    return res.status(200).json({
      success: true,
      booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch booking details.",
      error: error.message,
    });
  }
};

/**
 * @desc    Cancel a confirmed booking and restore available tickets
 * @route   PATCH /api/bookings/:id/cancel
 * @access  Private
 */
const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID format.",
      });
    }

    const booking = await Booking.findById(id).populate("event", "date title");

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    const isOwner = booking.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. You can only cancel your own bookings.",
      });
    }

    if (booking.bookingStatus === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "This booking is already cancelled.",
      });
    }

    if (booking.event && new Date(booking.event.date) < new Date()) {
      return res.status(400).json({
        success: false,
        message: "Cannot cancel a booking after the event has already occurred.",
      });
    }

    // Atomically mark as cancelled only if currently confirmed (prevents double ticket refund)
    const cancelledBooking = await Booking.findOneAndUpdate(
      { _id: id, bookingStatus: "confirmed" },
      { bookingStatus: "cancelled" },
      { returnDocument: "after" }
    );

    if (!cancelledBooking) {
      return res.status(400).json({
        success: false,
        message: "Booking was already cancelled.",
      });
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      booking.event._id,
      { $inc: { availableTickets: booking.quantity } },
      { returnDocument: "after" }
    );

    if (updatedEvent) {
      eventBus.emit("booking:cancelled", {
        eventId: updatedEvent._id.toString(),
        eventTitle: updatedEvent.title,
        availableTickets: updatedEvent.availableTickets,
        waitlistUserIds: (updatedEvent.waitlist || []).map((uid) =>
          uid.toString()
        ),
      });
    }

    return res.status(200).json({
      success: true,
      message: "Booking cancelled and tickets restored.",
      booking: cancelledBooking,
      updatedAvailableTickets: updatedEvent?.availableTickets,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to cancel booking.",
      error: error.message,
    });
  }
};

/**
 * @desc    Get all bookings/attendees for a specific event (Organizer / Admin)
 * @route   GET /api/bookings/event/:eventId
 * @access  Private (Organizer / Admin)
 */
const getEventAttendees = async (req, res) => {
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

    const isOwner = event.organizer.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. You can only view attendees for your own events.",
      });
    }

    const bookings = await Booking.find({ event: eventId })
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    // Compute quick summary stats for the organizer dashboard
    const confirmedBookings = bookings.filter(
      (item) => item.bookingStatus === "confirmed"
    );
    const confirmedTicketsSold = confirmedBookings.reduce(
      (sum, item) => sum + item.quantity,
      0
    );
    const totalRevenue = confirmedBookings.reduce(
      (sum, item) => sum + item.totalAmount,
      0
    );

    return res.status(200).json({
      success: true,
      event: {
        id: event._id,
        title: event.title,
        totalTickets: event.totalTickets,
        availableTickets: event.availableTickets,
        waitlistCount: event.waitlist.length,
      },
      summary: {
        totalBookings: bookings.length,
        confirmedTicketsSold,
        totalRevenue,
      },
      attendees: bookings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch event attendees.",
      error: error.message,
    });
  }
};

module.exports = {
  validateCoupon,
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getEventAttendees,
};
