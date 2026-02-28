const pool = require("../config/db");

// ADD TO WISHLIST
exports.addToWishlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const { product_id } = req.body;

    const existing = await pool.query(
      "SELECT * FROM wishlist WHERE user_id=$1 AND product_id=$2",
      [userId, product_id]
    );

    if (existing.rows.length > 0) {
      return res.json({ message: "Already in wishlist" });
    }

    await pool.query(
      "INSERT INTO wishlist (user_id, product_id) VALUES ($1, $2)",
      [userId, product_id]
    );

    res.json({ message: "Added to wishlist" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// GET WISHLIST
exports.getWishlist = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      "SELECT * FROM wishlist WHERE user_id=$1",
      [userId]
    );

    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};

// REMOVE FROM WISHLIST
exports.removeFromWishlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const productId = req.params.productId;

    await pool.query(
      "DELETE FROM wishlist WHERE user_id=$1 AND product_id=$2",
      [userId, productId]
    );

    res.json({ message: "Removed from wishlist" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};