console.log("ORDER ROUTES LOADED");

const express = require("express");
const router = express.Router();

const { verifyToken, adminMiddleware } = require("../middleware/authMiddleware");

const {
  createOrder,
  getMyOrders,
  getAllOrders,
  getVendorOrders,
  updateOrderStatus
} = require("../controllers/orderController");

// User routes
router.post("/", verifyToken, (req, res, next) => {
  console.log("CREATE ORDER HIT");
  next();
}, createOrder);
router.get("/my-orders", verifyToken, getMyOrders);

// Admin routes
router.get("/", verifyToken, adminMiddleware, getAllOrders);
router.put("/:id", verifyToken, adminMiddleware, updateOrderStatus);
router.get("/vendor", verifyToken, getVendorOrders);

module.exports = router;