const pool = require("../config/db");

exports.trackActivity = async (req, res) => {
  try {
    const userId = req.user.id;
    const { product_id, activity_type } = req.body;

    await pool.query(
      "INSERT INTO user_activity (user_id, product_id, activity_type) VALUES ($1, $2, $3)",
      [userId, product_id, activity_type]
    );

    res.json({ message: "Activity tracked" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
};