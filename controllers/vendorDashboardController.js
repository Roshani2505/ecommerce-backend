const pool = require("../config/db");

exports.getVendorDashboard = async (req, res) => {
  try {
    const vendorId = req.user.id;

    // =========================
    // TOTAL SALES
    // =========================
    const sales = await pool.query(
      `SELECT COALESCE(SUM(oi.price * oi.quantity),0) AS total_sales
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       WHERE p.vendor_id = $1`,
      [vendorId]
    );

    // =========================
    // TOTAL ORDERS
    // =========================
    const orders = await pool.query(
      `SELECT COUNT(DISTINCT oi.order_id) AS total_orders
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       WHERE p.vendor_id = $1`,
      [vendorId]
    );

    // =========================
    // LOW STOCK PRODUCTS
    // =========================
    const lowStock = await pool.query(
      `SELECT id, name, stock 
       FROM products 
       WHERE vendor_id = $1 AND stock <= 3`,
      [vendorId]
    );

    // =========================
    // POPULAR PRODUCTS
    // =========================
    const popular = await pool.query(
      `SELECT p.name, SUM(oi.quantity) AS sold
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       WHERE p.vendor_id = $1
       GROUP BY p.name
       ORDER BY sold DESC
       LIMIT 5`,
      [vendorId]
    );

    // =========================
    // REFERRAL STATS (SAFE)
    // =========================
    let referralCount = 0;

    try {
      const referrals = await pool.query(
        `SELECT COUNT(*) AS total FROM referrals WHERE user_id = $1`,
        [vendorId]
      );

      referralCount = referrals.rows[0].total;
    } catch {
      referralCount = 0; // if table mismatch, no crash
    }

    // =========================
    // FINAL RESPONSE
    // =========================
    res.json({
      totalSales: Number(sales.rows[0].total_sales),
      totalOrders: Number(orders.rows[0].total_orders),
      lowStockProducts: lowStock.rows,
      popularProducts: popular.rows,
      referralCount
    });

  } catch (err) {
    console.error("DASHBOARD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};