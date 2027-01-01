const express = require("express");

const authMiddleware = require("../middleware/auth.middleware");
const adminMiddleware = require("../middleware/admin.middleware");

const {
  getUsers,
  updateUserStatus,
  updateUserRole,
  updateUserProfile
} = require("../controllers/admin.controller");

const router = express.Router();

router.use(authMiddleware, adminMiddleware);

router.get("/users", getUsers);

router.put("/users/:id/status", updateUserStatus);

router.put("/users/:id/role", updateUserRole);

router.put("/users/:id/profile", updateUserProfile);

module.exports = router;