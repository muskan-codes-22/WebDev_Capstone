const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Event description is required"],
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Event category is required"],
      enum: [
        "Music",
        "Technology",
        "Sports",
        "Workshop",
        "Arts",
        "Business",
        "Other",
      ],
      default: "Other",
    },
    date: {
      type: Date,
      required: [true, "Event date is required"],
    },
    venue: {
      type: String,
      required: [true, "Event venue is required"],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "Ticket price is required"],
      min: [0, "Price cannot be negative"],
    },
    totalTickets: {
      type: Number,
      required: [true, "Total tickets count is required"],
      min: [1, "Total tickets must be at least 1"],
    },
    availableTickets: {
      type: Number,
      required: [true, "Available tickets count is required"],
      min: [0, "Available tickets cannot be negative"],
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Organizer reference is required"],
    },
    imageUrl: {
      type: String,
      trim: true,
      default: "",
    },
    // Optional rich details displayed on the Event Details page
    duration: {
      type: String,
      trim: true,
      default: "3 hours",
    },
    language: {
      type: String,
      trim: true,
      default: "English / Hindi",
    },
    ageLimit: {
      type: String,
      trim: true,
      default: "All ages",
    },
    highlights: {
      type: [String],
      default: [],
    },
    schedule: [
      {
        time: { type: String, trim: true },
        label: { type: String, trim: true },
      },
    ],
    faqs: [
      {
        q: { type: String, trim: true },
        a: { type: String, trim: true },
      },
    ],
    artists: [
      {
        name: { type: String, trim: true },
        role: { type: String, trim: true },
        image: { type: String, trim: true, default: "" },
      },
    ],
    mapUrl: {
      type: String,
      trim: true,
      default: "",
    },
    // Stores users who joined the waitlist when availableTickets reaches 0
    waitlist: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
  }
);

const Event = mongoose.model("Event", eventSchema);

module.exports = Event;
