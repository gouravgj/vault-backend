const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/db");

const Document = sequelize.define(
  "Document",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    fileName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    // Storing the actual binary file in the DB
    fileData: {
      type: DataTypes.BLOB,
      allowNull: false,
    },
    category: {
      type: DataTypes.ENUM("ID", "Finance", "Medical", "Education", "Other"),
      defaultValue: "Other",
    },
    extractedText: {
      type: DataTypes.TEXT, // Use TEXT instead of STRING for long PDF content
      allowNull: true,
    },
    fileHash: {
      type: DataTypes.STRING,
      allowNull: true, // Set to true initially so old files don't break
    },
    summary: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    fileSize: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    mimeType: {
      type: DataTypes.STRING,
      defaultValue: "application/pdf",
    },
    embedding: {
      type: DataTypes.VECTOR(3072), // 768 is the default for many Gemini models
      allowNull: true,
    },
    // Link to the User
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = Document;
