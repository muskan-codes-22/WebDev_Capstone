const mongoose = require("mongoose");

/**
 * Connects the backend to MongoDB using the URI stored in process.env.MONGO_URI.
 * Keeping this in config/db.js separates database setup from server routing logic.
 */
const connectDB = async () => {
  try {
    const connection = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${connection.connection.host}/${connection.connection.name}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    // Exit with failure code 1 if the database cannot be reached at startup
    process.exit(1);
  }
};

module.exports = connectDB;
