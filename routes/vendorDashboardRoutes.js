const express = require("express");
const router = express.Router();

const { verifyToken } = require("../middleware/authMiddleware");
const { getVendorDashboard } = require("../controllers/vendorDashboardController");

router.get("/", verifyToken, getVendorDashboard);

module.exports = router;