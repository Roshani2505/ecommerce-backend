const express = require("express");
const router = express.Router();

const { verifyToken } = require("../middleware/authMiddleware");

const {
  createReferral,
  trackClick,
  getReferralDashboard
} = require("../controllers/referralController");

// ✅ Create referral
router.post("/", verifyToken, createReferral);

// ✅ Dashboard (IMPORTANT: must be BEFORE dynamic route)
router.get("/dashboard", verifyToken, getReferralDashboard);

// ✅ Track click (dynamic route MUST be last)
router.get("/click/:code", trackClick);

module.exports = router;