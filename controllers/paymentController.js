const createPayment = async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount) {
      return res.status(400).json({
        success: false,
        message: "Amount required",
      });
    }

    // 🔥 Fake Payment Logic (Simulation)
    const transactionId = "TXN_" + Date.now();

    res.json({
      success: true,
      message: "Payment successful",
      transactionId,
    });

  } catch (err) {
    console.error("PAYMENT ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Payment failed",
    });
  }
};

module.exports = {
  createPayment,
};