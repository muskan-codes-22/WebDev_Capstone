const EventEmitter = require("events");

/**
 * Shared Node.js EventEmitter (eventBus) for decoupled backend communication.
 * Controllers emit domain events (e.g., "booking:created", "booking:cancelled")
 * without needing to know how Socket.IO or other listeners react to them.
 */
const eventBus = new EventEmitter();

module.exports = eventBus;
