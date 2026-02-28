const pool = require("../config/db");

// =========================
// CREATE REFERRAL
// =========================
exports.createReferral = async (req, res) => {
  try {
    const userId = req.user.id;
    const { product_id } = req.body;

    if (!product_id) {
      return res.status(400).json({ message: "Product ID required" });
    }

    const code = Math.random().toString(36).substring(2, 8);

    const newReferral = await pool.query(
      `INSERT INTO referrals (user_id, product_id, code, clicks, conversions)
       VALUES ($1, $2, $3, 0, 0)
       RETURNING *`,
      [userId, product_id, code]
    );

    const referralLink = `http://localhost:3000/product/${product_id}?ref=${code}`;

    res.json({
      message: "Referral link generated",
      link: referralLink,
      data: newReferral.rows[0]
    });

  } catch (err) {
    console.error("REFERRAL ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// =========================
// TRACK CLICK
// =========================
exports.trackClick = async (req, res) => {
  try {
    const { code } = req.params;

    const referral = await pool.query(
      "SELECT * FROM referrals WHERE code=$1",
      [code]
    );

    if (referral.rows.length === 0) {
      return res.status(404).json({ message: "Invalid referral" });
    }

    await pool.query(
      "UPDATE referrals SET clicks = clicks + 1 WHERE code=$1",
      [code]
    );

    res.json({ message: "Click tracked" });

  } catch (err) {
    console.error("CLICK ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// =========================
// TRACK CONVERSION
// =========================
exports.trackConversion = async (code) => {
  try {
    if (!code) return;

    await pool.query(
      "UPDATE referrals SET conversions = conversions + 1 WHERE code=$1",
      [code]
    );

  } catch (err) {
    console.error("CONVERSION ERROR:", err);
  }
};

// =========================
// DASHBOARD
// =========================
exports.getReferralDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    const referrals = await pool.query(
      "SELECT * FROM referrals WHERE user_id = $1",
      [userId]
    );

    const totalClicks = await pool.query(
      "SELECT COALESCE(SUM(clicks), 0) as total FROM referrals WHERE user_id=$1",
      [userId]
    );

    const totalConversions = await pool.query(
      "SELECT COALESCE(SUM(conversions), 0) as total FROM referrals WHERE user_id=$1",
      [userId]
    );

    res.json({
      totalLinks: referrals.rows.length,
      totalClicks: totalClicks.rows[0].total,
      totalConversions: totalConversions.rows[0].total,
      data: referrals.rows
    });

  } catch (err) {
    console.error("DASHBOARD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};