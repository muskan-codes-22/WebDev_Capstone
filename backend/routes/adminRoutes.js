const express = require("express");
const {
  getAllUsers,
  updateUserRole,
  deleteUser,
  getAllAdminEvents,
} = require("../controllers/adminController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// Base path: /api/admin
// Every admin route requires a valid JWT (protect) AND the "admin" role
router.get("/users", protect, authorizeRoles("admin"), getAllUsers);
router.patch("/users/:id/role", protect, authorizeRoles("admin"), updateUserRole);
router.delete("/users/:id", protect, authorizeRoles("admin"), deleteUser);
router.get("/events", protect, authorizeRoles("admin"), getAllAdminEvents);

module.exports = router;
