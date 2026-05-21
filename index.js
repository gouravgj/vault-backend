const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { connectDB, sequelize } = require("./src/config/db");
const Document = require("./src/models/document");

// Import Routes
const uploadRoutes = require("./src/routes/uploadRoutes");
const documentRoutes = require("./src/routes/documentRoutes");
const authRoutes = require("./src/routes/authRoutes");
const searchRoutes = require("./src/routes/searchRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// --- ROUTES INTEGRATION ---

// 1. Auth: http://10.107.70.106:3000/api/auth/...
app.use("/api/auth", authRoutes);

// 2. Upload: http://10.107.70.106:3000/api/upload
// Note: Changed prefix from '/api' to '/api/upload' to avoid 404 overlaps
app.use("/api/upload", uploadRoutes);

// 3. Documents: http://10.107.70.106:3000/api/documents
app.use("/api/documents", documentRoutes);

// 4. Search: http://10.107.70.106:3000/api/search/semantic
app.use("/api/search", searchRoutes);

// --- DATABASE & SERVER ---

const startServer = async () => {
  try {
    await connectDB();

    // After running once with { force: true }, change it back to { alter: true }
    // so you don't lose your uploaded resume every time the server restarts!
    await sequelize.sync({ alter: true });
    console.log(">>> Database & Tables: SYNCED");

    const PORT = process.env.PORT || 3000;
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`>>> Server active on port ${PORT}`);
    });
  } catch (err) {
    console.error("Sync error:", err);
  }
};

startServer();
