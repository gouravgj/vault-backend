const express = require("express");
const router = express.Router();
const Document = require("../models/document");
const authMiddleware = require("../middleware/authMiddleware");
const documentController = require("../controllers/documentController")
// const { authenticateToken } = require("../middleware/authMiddleware"); // Your existing auth middleware
const searchController = require("../controllers/searchController");
// This matches GET http://10.107.70.106:3000/api/documents
router.get("/", authMiddleware, async (req, res) => {
  try {
    const docs = await Document.findAll({
      where: { userId: req.user.id },
      attributes: { exclude: ["fileData"] }, // EXCLUDE the heavy binary data
      order: [["createdAt", "DESC"]],
    });
    res.json(docs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const document = await Document.findOne({
      where: {
        id: id,
        userId: req.user.id, // Security: Only get if it belongs to the logged-in user
      },
      attributes: { exclude: ["fileData"] }, // Don't send the heavy binary data here
    });

    if (!document) {
      return res
        .status(404)
        .json({ error: "Document not found in your vault" });
    }

    res.json(document);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// src/routes/documentRoutes.js

router.get("/:id/view", authMiddleware, async (req, res) => {
  try {
    const document = await Document.findOne({
      where: { id: req.params.id, userId: req.user.id }
    });

    if (!document) return res.status(404).send("File not found");

    // Tell the browser/app what kind of file it is
    res.setHeader('Content-Type', document.mimeType);
    // Optional: Force download instead of view in browser
    // res.setHeader('Content-Disposition', `attachment; filename=${document.fileName}`);

    // Send the binary buffer directly
    res.send(document.fileData);
  } catch (error) {
    res.status(500).send(error.message);
  }
});
router.post("/:id/chat", authMiddleware, documentController.chatWithDocument);
router.post(
  "/search/semantic",
  authMiddleware,
  searchController.semanticSearch,
);
router.delete("/:id", authMiddleware, documentController.deleteDocument);
module.exports = router;

