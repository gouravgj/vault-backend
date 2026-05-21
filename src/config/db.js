const { Sequelize } = require("sequelize");
const pgvector = require("pgvector/sequelize");
require("dotenv").config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: "postgres",
    logging: false,
  },
);

// 1. Register the helper
pgvector.registerType(Sequelize);

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log(">>> PostgreSQL Connection: SUCCESS");

    // 2. FORCE the extension to load in this session
    await sequelize.query("CREATE EXTENSION IF NOT EXISTS vector;");
    console.log(">>> pgvector Extension: VERIFIED ACTIVE");

    // 3. Sync existing tables
    await sequelize.sync({ alter: true });
    console.log(">>> Vault Schema Sync: SUCCESS");
  } catch (error) {
    console.error(">>> Vault DB Error:", error.message);
  }
};

module.exports = { sequelize, connectDB };
