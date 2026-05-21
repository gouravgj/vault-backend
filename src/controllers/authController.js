const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const OTP = require("../models/Otp");
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const { log } = require("console");
const passwordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

function checkPassword(password) {
  if (passwordRegex.test(password)) {
    return true;
  } else {
    return false;
  }
}
exports.signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    console.log("Hello signup");
    
    // Check if user exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser)
      return res.status(400).json({ error: "Email already in use" });
    if (checkPassword(password)) {
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const user = await User.create({ name, email, password: hashedPassword });

      res.status(201).json({ message: "User created successfully" });
    } else {
      res.json({ message: "Password do not meet requirements " });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(404).json({ error: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: "Invalid credentials" });

    // Generate JWT Token
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};


// 1. GENERATE & SEND
exports.sendEmailOTP = async (req, res) => {
  const { email } = req.body;
  const generatedOtp = crypto.randomInt(100000, 999999).toString();
  const expiry = new Date(Date.now() + 5 * 60000); // Valid for 5 mins
  
  
  try {
    // Persistent storage in DB
    await OTP.create({ email, otp: generatedOtp, expiresAt: expiry });

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });
    
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Verify your Vault Account",
      html: `<h3>Your Verification Code: ${generatedOtp}</h3>`,
    });
    res.status(200).json({ success: true, message: "OTP sent to your email" });
  } catch (error) {
    console.log(error);
    
    res.status(500).json({ success: false, error: "Email delivery failed" });
  }
};

// 2. VERIFY
exports.verifyEmailOTP = async (req, res) => {
  const { email, code } = req.body;

  try {
    const record = await OTP.findOne({
      where: { email, otp: code, isUsed: false },
      order: [["createdAt", "DESC"]],
    });

    if (!record || new Date() > record.expiresAt) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or expired OTP" });
    }

    // INDUSTRY STANDARD: Mark as used so it cannot be reused
    await record.update({ isUsed: true });

    res.status(200).json({ success: true, message: "Verification successful" });
  } catch (error) {
    res.status(500).json({ success: false, error: "Internal server error" });
  }
};