const pool = require("../config/db");

// ADD REVIEW
exports.addReview = async (req, res) => {
  try {
    const userId = req.user.id;
    const { product_id, rating, comment } = req.body;

    if (!product_id || !rating) {
      return res.status(400).json({
        success: false,
        message: "Product and rating required"
      });
    }

    await pool.query(
      "INSERT INTO reviews (user_id, product_id, rating, comment) VALUES ($1, $2, $3, $4)",
      [userId, product_id, rating, comment]
    );

    res.json({
      success: true,
      message: "Review added"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};

// GET REVIEWS
exports.getReviews = async (req, res) => {
  try {
    const productId = req.params.productId;

    const result = await pool.query(
      "SELECT * FROM reviews WHERE product_id=$1 ORDER BY created_at DESC",
      [productId]
    );

    res.json({
      success: true,
      data: result.rows
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};