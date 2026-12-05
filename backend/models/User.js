const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      // Password is required for normal email/password accounts,
      // but optional when the user signs in via GitHub OAuth.
      required: [
        function () {
          return !this.githubId;
        },
        "Password is required",
      ],
      minlength: [6, "Password must be at least 6 characters"],
    },
    role: {
      type: String,
      enum: ["user", "organizer", "admin"],
      default: "user",
    },
    githubId: {
      type: String,
      // sparse: true allows multiple normal users without a githubId,
      // while still enforcing uniqueness whenever a githubId is present.
      unique: true,
      sparse: true,
    },
    // Saved / wishlisted events toggled from Event Details
    savedEvents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Event",
      },
    ],
  },
  {
    // Automatically adds createdAt and updatedAt fields
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

module.exports = User;
