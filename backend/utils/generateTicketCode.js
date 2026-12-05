const crypto = require("crypto");

/**
 * Generates a unique, human-readable ticket code for every confirmed booking.
 * Example output: EVT-8F3A19C2
 */
const generateTicketCode = () => {
  const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `EVT-${randomPart}`;
};

module.exports = generateTicketCode;
