const express = require("express");
const router = express.Router();

const { verifyToken } = require("../middleware/authMiddleware");
const { getVendorDashboard } = require("../controllers/dashboardController");

router.get("/", verifyToken, getVendorDashboard);

module.exports = router;