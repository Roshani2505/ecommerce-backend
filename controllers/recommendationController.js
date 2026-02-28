const pool = require("../config/db");

exports.getRecommendations = async (req, res) => {
  try {
    const userId = req.user.id;

    // 🔥 STEP 1: Get user's orders
    const orders = await pool.query(
      "SELECT id FROM orders WHERE user_id = $1",
      [userId]
    );

    const orderIds = orders.rows.map(o => o.id);

    let productIds = [];

    // 🔥 STEP 2: Get products from those orders
    if (orderIds.length > 0) {
      const orderItems = await pool.query(
        "SELECT product_id FROM order_items WHERE order_id = ANY($1)",
        [orderIds]
      );

      productIds = orderItems.rows.map(p => p.product_id);
    }

    // 🔥 STEP 3: Add browsing history
    const activity = await pool.query(
      "SELECT product_id FROM user_activity WHERE user_id = $1 ORDER BY created_at DESC LIMIT 5",
      [userId]
    );

    const activityProducts = activity.rows.map(a => a.product_id);

    const allProductIds = [...productIds, ...activityProducts];

    // 🔥 STEP 4: If no data → fallback
    if (allProductIds.length === 0) {
      const fallback = await pool.query(
        "SELECT * FROM products LIMIT 5"
      );
      return res.json(fallback.rows);
    }

    // 🔥 STEP 5: Get categories
    const categories = await pool.query(
  "SELECT DISTINCT category FROM products WHERE id = ANY($1)",
  [allProductIds]
);

const categoryNames = categories.rows.map(c => c.category);

    // 🔥 STEP 6: Recommend
    const recommendations = await pool.query(
  "SELECT * FROM products WHERE category = ANY($1) LIMIT 10",
  [categoryNames]
);

    res.json(recommendations.rows);

  } catch (err) {
    console.error("RECOMMENDATION ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
};