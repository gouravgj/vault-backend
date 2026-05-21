const express = require("express");
const router = express.Router();
const multer = require("multer");
const uploadController = require("../controllers/uploadController");
const authMiddleware = require("../middleware/authMiddleware");

// Using Memory Storage for Database Blobs
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB Limit
});

router.post(
  "/",
  authMiddleware, // Added the missing comma here
  upload.single("file"),
  uploadController.uploadAndProcess,
);

module.exports = router;
