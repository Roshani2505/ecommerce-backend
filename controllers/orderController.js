const pool = require("../config/db");
const { trackConversion } = require("./referralController");

//==========================
// CREAT USER
//==========================

const createOrder = async (req, res) => {
  try {
    const userId = req.user.id;
    const { couponCode, address, phone } = req.body;
    const { ref } = req.query;

    // =========================
    // GET CART
    // =========================
    const cartResult = await pool.query(
      "SELECT * FROM carts WHERE user_id = $1",
      [userId]
    );

    if (cartResult.rows.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    const cartId = cartResult.rows[0].id;

    const cartItems = await pool.query(
      `SELECT ci.product_id, ci.quantity, p.price, p.stock, p.name, p.vendor_id
       FROM cart_items ci
       JOIN products p ON ci.product_id = p.id
       WHERE ci.cart_id = $1`,
      [cartId]
    );

    if (cartItems.rows.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    // =========================
    // STOCK CHECK
    // =========================
    for (let item of cartItems.rows) {
      if (item.stock <= 0) {
        return res.status(400).json({
          message: `${item.name} is out of stock`,
        });
      }

      if (item.stock < item.quantity) {
        return res.status(400).json({
          message: `Only ${item.stock} ${item.name} available`,
        });
      }
    }

    // =========================
    // 🔥 TOTAL CALCULATION (CORRECT)
    // =========================
    let totalPrice = 0;

    for (let item of cartItems.rows) {
      const price = Number(item.price);
      const qty = Number(item.quantity);

      if (isNaN(price) || isNaN(qty)) {
        return res.status(400).json({
          message: "Invalid product data",
        });
      }

      totalPrice += price * qty;
    }

    let finalPrice = totalPrice;

    // =========================
    // COUPON
    // =========================
    if (couponCode) {
      const couponResult = await pool.query(
        "SELECT * FROM coupons WHERE code=$1",
        [couponCode]
      );

      if (couponResult.rows.length === 0) {
        return res.status(400).json({ message: "Invalid coupon" });
      }

      const coupon = couponResult.rows[0];

      if (coupon.expiry && new Date(coupon.expiry) < new Date()) {
        return res.status(400).json({ message: "Coupon expired" });
      }

      const discountAmount = (coupon.discount / 100) * totalPrice;
      finalPrice = totalPrice - discountAmount;
    }

    // =========================
    // CREATE ORDER
    // =========================
    const newOrder = await pool.query(
      `INSERT INTO orders 
      (user_id, total_price, status, address, phone, timeline, payment_status) 
      VALUES ($1, $2, $3, $4, $5, $6, $7) 
      RETURNING *`,
      [
        userId,
        finalPrice,
        "Order Received",
        address,
        phone,
        [
          {
            status: "Order Received",
            time: new Date(),
          },
        ],
        "pending",
      ]
    );

    await pool.query(
  "UPDATE orders SET timeline = $1 WHERE id = $2",
  [
    JSON.stringify([
      {
        status: "Order Received",
        time: new Date()
      }
    ]),
    newOrder.rows[0].id
  ]
);

    const orderId = newOrder.rows[0].id;

    // =========================
    // INSERT ITEMS
    // =========================
    for (let item of cartItems.rows) {
      await pool.query(
        `INSERT INTO order_items 
        (order_id, product_id, quantity, price, vendor_id) 
        VALUES ($1, $2, $3, $4, $5)`,
        [orderId, item.product_id, item.quantity, item.price, item.vendor_id]
      );

      await pool.query(
        "UPDATE products SET stock = stock - $1 WHERE id = $2",
        [item.quantity, item.product_id]
      );
    }

    // =========================
    // CLEAR CART
    // =========================
    await pool.query(
      "DELETE FROM cart_items WHERE cart_id = $1",
      [cartId]
    );

    // =========================
    // REFERRAL
    // =========================
    if (ref) {
      await trackConversion(ref);
    }

    res.json({
      message: "Order placed successfully",
      totalPrice,
      finalPrice,
      order: newOrder.rows[0],
    });

  } catch (err) {
    console.error("ORDER ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
};
// =========================
// GET MY ORDERS (User)
// =========================
const getMyOrders = async (req, res) => {
  try {
    const userId = req.user.id;

    const orders = await pool.query(
      "SELECT * FROM orders WHERE user_id = $1 ORDER BY id DESC",
      [userId]
    );

    res.json(orders.rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// =========================
// GET ALL ORDERS (Admin)
// =========================
const getAllOrders = async (req, res) => {
  try {
    const orders = await pool.query(
      "SELECT * FROM orders ORDER BY id DESC"
    );

    res.json(orders.rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// =========================
// GET VENDOR ORDERS
// =========================
const getVendorOrders = async (req, res) => {
  try {
    const vendorId = req.user.id;

    const orders = await pool.query(
      `
      SELECT 
        o.id AS order_id,
        o.status,
        o.created_at,
        p.name AS product_name,
        oi.quantity,
        oi.price
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      JOIN products p ON oi.product_id = p.id
      WHERE p.vendor_id = $1
      ORDER BY o.created_at DESC
      `,
      [vendorId]
    );

    res.json(orders.rows);

  } catch (err) {
    console.error("VENDOR ORDERS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// =========================
// UPDATE ORDER STATUS (Admin)
// =========================
const updateOrderStatus = async (req, res) => {
  try {
    const orderId = req.params.id;
    const { status } = req.body;

    const existing = await pool.query(
      "SELECT timeline FROM orders WHERE id=$1",
      [orderId]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }

    // 🔥 FIX: PARSE JSON SAFELY
    let timeline = [];

    if (existing.rows[0].timeline) {
      try {
        timeline = JSON.parse(existing.rows[0].timeline);
      } catch (e) {
        timeline = [];
      }
    }

    timeline.push({
      status,
      time: new Date()
    });

    const updatedOrder = await pool.query(
      `UPDATE orders 
       SET status = $1, timeline = $2 
       WHERE id = $3 
       RETURNING *`,
      [status, JSON.stringify(timeline), orderId]
    );

    res.json(updatedOrder.rows[0]);

  } catch (err) {
    console.error("UPDATE STATUS ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  getVendorOrders, 
  updateOrderStatus
};