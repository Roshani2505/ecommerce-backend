const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middleware/authMiddleware");
const { trackActivity } = require("../controllers/activityController");

router.post("/", verifyToken, trackActivity);

module.exports = router;