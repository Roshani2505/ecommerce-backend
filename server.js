require("dotenv").config();
const express = require("express");
const cors= require("cors");

const app = express(); // ✅ FIRST create app

app.use(express.json()); // ✅ middleware
app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));

// Routes
const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");
const cartRoutes = require("./routes/cartRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const couponRoutes = require("./routes/couponRoutes");
const activityRoutes = require("./routes/activityRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");
const referralRoutes = require("./routes/referralRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const vendorDashboardRoutes = require("./routes/vendorDashboardRoutes");

app.use((req, res, next) => {
  console.log("REQUEST:", req.method, req.url);
  next();
});

app.use("/api/auth", authRoutes);
app.use("/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/cart", cartRoutes); // ✅ now correct place
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/activity", activityRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/referrals", referralRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/vendor/dashboard", vendorDashboardRoutes);

app.use((err, req, res, next) => {
  console.error("GLOBAL ERROR:", err);
  res.status(500).json({ message: "Server crash" });
});

// Test route
app.get("/test", (req, res) => {
  res.send("Server is working");
});


// Start server
app.listen(5000, () => {
  console.log("🚀 Server running on port 5000");
});