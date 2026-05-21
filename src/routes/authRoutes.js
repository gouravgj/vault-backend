const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware")

router.post("/signup", authController.signup);
router.post("/login", authController.login);
router.post('/send-otp', authController.sendEmailOTP); // This must match Config.ts
router.post('/verify-otp', authController.verifyEmailOTP); // This must match Config.ts
router.post("/logout", authMiddleware, (req, res) => {
  // In a basic JWT setup, the client just deletes the token.
  // For high security, you'd add the current token to a Redis blacklist here.
  res.status(200).json({ message: "Logged out successfully" });
});
module.exports = router;
