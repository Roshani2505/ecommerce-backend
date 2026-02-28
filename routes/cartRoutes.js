const express = require("express");
const router = express.Router();

const { verifyToken } = require("../middleware/authMiddleware");

const {
  addToCart,
  getCart,
  updateCartItem,
  removeFromCart
} = require("../controllers/cartController");

// ALL routes must have verifyToken
router.post("/", verifyToken, addToCart);
router.get("/", verifyToken, getCart);
router.put("/", verifyToken, updateCartItem);   // ✅ FIXED
router.delete("/:productId", verifyToken, removeFromCart);

module.exports = router;