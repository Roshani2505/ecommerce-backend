const express = require("express");
const router = express.Router();

const { verifyToken } = require("../middleware/authMiddleware");

const {
  addProduct,
  getProducts,
  deleteProduct,
  updateProduct,
  getCategories,
  getFeaturedProducts,
  getNewArrivals,
  getOnSaleProducts,
  getTopVendors,
  getProductById,      // ✅ MUST BE HERE
  compareProducts      // ✅ ADD THIS ALSO
} = require("../controllers/productController");

// =========================
// CREATE PRODUCT
// =========================
router.post("/", verifyToken, addProduct);

// =========================
// PUBLIC ROUTES
// =========================
router.get("/", getProducts);
router.get("/categories", getCategories);
router.get("/featured", getFeaturedProducts);
router.get("/new", getNewArrivals);
router.get("/sale", getOnSaleProducts);
router.get("/top-vendors", getTopVendors);
router.get("/compare", compareProducts);   // ✅ ADD THIS

// ⚠ IMPORTANT: KEEP THIS LAST
router.get("/:id", getProductById);

// =========================
// PROTECTED ROUTES
// =========================
router.delete("/:id", verifyToken, deleteProduct);
router.put("/:id", verifyToken, updateProduct);

module.exports = router;