exports.addToCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { product_id, quantity } = req.body;

    if (!product_id) {
      return res.status(400).json({ message: "Product ID required" });
    }

    // 🔥 GET OR CREATE CART
    let cart = await pool.query(
      "SELECT * FROM carts WHERE user_id = $1",
      [userId]
    );

    if (cart.rows.length === 0) {
      const newCart = await pool.query(
        "INSERT INTO carts (user_id) VALUES ($1) RETURNING *",
        [userId]
      );
      cart = newCart;
    }

    const cartId = cart.rows[0].id;

    // 🔥 CHECK IF PRODUCT EXISTS
    const product = await pool.query(
      "SELECT * FROM products WHERE id = $1",
      [product_id]
    );

    if (product.rows.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    // 🔥 CHECK IF ITEM ALREADY IN CART
    const existingItem = await pool.query(
      "SELECT * FROM cart_items WHERE cart_id=$1 AND product_id=$2",
      [cartId, product_id]
    );

    if (existingItem.rows.length > 0) {
      await pool.query(
        "UPDATE cart_items SET quantity = quantity + $1 WHERE cart_id=$2 AND product_id=$3",
        [quantity || 1, cartId, product_id]
      );
    } else {
      await pool.query(
        "INSERT INTO cart_items (cart_id, product_id, quantity) VALUES ($1, $2, $3)",
        [cartId, product_id, quantity || 1]
      );
    }

    res.json({ message: "Added to cart" });

  } catch (err) {
    console.error("CART ERROR:", err); // 🔥 THIS WILL SHOW REAL ERROR
    res.status(500).json({ message: "Server error" });
  }
};