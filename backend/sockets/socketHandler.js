const { Server } = require("socket.io");
const eventBus = require("../utils/eventEmitter");

/**
 * Attaches Socket.IO to the HTTP server and bridges Node.js EventEmitter
 * events to connected React clients in real time.
 */
const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: [
        process.env.CLIENT_URL || "http://localhost:5173",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
      ],
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Clients join a room named after their user ID so we can send targeted alerts
    socket.on("joinUserRoom", (userId) => {
      if (userId) {
        socket.join(`user:${userId}`);
      }
    });

    // Live viewer counter per event page
    socket.on("joinEventRoom", (eventId) => {
      if (!eventId) return;
      const roomName = `event:${eventId}`;
      socket.join(roomName);
      const count = io.sockets.adapter.rooms.get(roomName)?.size || 1;
      io.to(roomName).emit("eventViewerCount", { eventId, count });
    });

    socket.on("leaveEventRoom", (eventId) => {
      if (!eventId) return;
      const roomName = `event:${eventId}`;
      socket.leave(roomName);
      const count = io.sockets.adapter.rooms.get(roomName)?.size || 0;
      io.to(roomName).emit("eventViewerCount", { eventId, count });
    });

    socket.on("disconnecting", () => {
      for (const roomName of socket.rooms) {
        if (roomName.startsWith("event:")) {
          const eventId = roomName.replace("event:", "");
          const currentSize = io.sockets.adapter.rooms.get(roomName)?.size || 1;
          io.to(roomName).emit("eventViewerCount", {
            eventId,
            count: Math.max(0, currentSize - 1),
          });
        }
      }
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  // Listen for new bookings from bookingController
  eventBus.on("booking:created", (data) => {
    // 1. Update ticket availability in real time for all users viewing events
    io.emit("ticketAvailabilityUpdated", {
      eventId: data.eventId,
      availableTickets: data.availableTickets,
    });

    // 2. Notify the event organizer in real time
    if (data.organizerId) {
      io.to(`user:${data.organizerId}`).emit("bookingNotification", {
        id: Date.now(),
        type: "booking",
        eventId: data.eventId,
        message: `${data.attendeeName} booked ${data.quantity} ticket(s) for "${data.eventTitle}".`,
      });
    }
  });

  // Listen for cancelled bookings from bookingController
  eventBus.on("booking:cancelled", (data) => {
    // 1. Broadcast restored ticket count to all users
    io.emit("ticketAvailabilityUpdated", {
      eventId: data.eventId,
      availableTickets: data.availableTickets,
    });

    // 2. Notify any waitlisted users that tickets just reopened
    if (Array.isArray(data.waitlistUserIds) && data.waitlistUserIds.length > 0) {
      data.waitlistUserIds.forEach((waitlistedId) => {
        io.to(`user:${waitlistedId}`).emit("bookingNotification", {
          id: `${Date.now()}-${waitlistedId}`,
          type: "waitlist",
          eventId: data.eventId,
          message: `Tickets are now available for "${data.eventTitle}"!`,
        });
      });
    }
  });

  return io;
};

module.exports = initSocket;
