const pool = require("../config/db");

// =========================
// VENDOR DASHBOARD
// =========================
exports.getVendorDashboard = async (req, res) => {
  try {
    const vendorId = req.user.id;

    // 🔥 TOTAL SALES
    const salesResult = await pool.query(
      `
      SELECT COALESCE(SUM(oi.price * oi.quantity),0) AS total_sales
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE p.vendor_id = $1
      `,
      [vendorId]
    );

    // 🔥 TOTAL ORDERS
    const ordersResult = await pool.query(
      `
      SELECT COUNT(DISTINCT oi.order_id) AS total_orders
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE p.vendor_id = $1
      `,
      [vendorId]
    );

    // 🔥 LOW STOCK PRODUCTS
    const lowStock = await pool.query(
      `
      SELECT id, name, stock
      FROM products
      WHERE vendor_id = $1 AND stock <= 5
      `,
      [vendorId]
    );

    // 🔥 TOP PRODUCTS
    const topProducts = await pool.query(
      `
      SELECT p.name, SUM(oi.quantity) as total_sold
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE p.vendor_id = $1
      GROUP BY p.name
      ORDER BY total_sold DESC
      LIMIT 5
      `,
      [vendorId]
    );

    res.json({
      totalSales: salesResult.rows[0].total_sales,
      totalOrders: ordersResult.rows[0].total_orders,
      lowStockProducts: lowStock.rows,
      topProducts: topProducts.rows,
    });

  } catch (err) {
    console.error("DASHBOARD ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};