const express = require("express");
const router = express.Router();

router.post("/pay", async (req, res) => {
  const { amount } = req.body;

  if (!amount) {
    return res.status(400).json({ message: "Amount required" });
  }

  // 🔥 Fake success response
  res.json({
    success: true,
    message: "Payment successful",
    transactionId: "TXN" + Date.now()
  });
});

module.exports = router;