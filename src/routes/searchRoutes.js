const express = require("express");
const router = express.Router();
const searchController = require("../controllers/searchController");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/semantic", authMiddleware, searchController.semanticSearch);

module.exports = router;
