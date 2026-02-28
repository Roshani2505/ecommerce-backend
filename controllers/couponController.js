const pool = require("../config/db");

// APPLY COUPON
exports.applyCoupon = async (req, res) => {
  try {
    const { code, totalAmount } = req.body;

    if (!code || !totalAmount) {
      return res.status(400).json({
        success: false,
        message: "Code and totalAmount required"
      });
    }

    const result = await pool.query(
      "SELECT * FROM coupons WHERE code=$1",
      [code]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Invalid coupon"
      });
    }

    const coupon = result.rows[0];

    // 🔥 FIXED FIELD NAME
    if (coupon.expiry && new Date(coupon.expiry) < new Date()) {
      return res.status(400).json({
        success: false,
        message: "Coupon expired"
      });
    }

    // 🔥 FIXED DISCOUNT CALCULATION
    const discountAmount = (coupon.discount / 100) * totalAmount;
    const finalAmount = totalAmount - discountAmount;

    res.json({
      success: true,
      message: "Coupon applied successfully",
      data: {
        originalAmount: totalAmount,
        discount: discountAmount,
        finalAmount
      }
    });

  } catch (err) {
    console.error("COUPON ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};