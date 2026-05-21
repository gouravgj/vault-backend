const { GoogleGenerativeAI } = require("@google/generative-ai");
const { sequelize } = require("../config/db");
const Document = require("../models/document");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// 1. UPDATED: Use the 3072-dimension model to match your uploads
const EMBEDDING_MODEL = "gemini-embedding-2";

/**
 * Helper: Convert query text to a vector
 */
async function generateQueryEmbedding(text) {
  const model = genAI.getGenerativeModel({ model: EMBEDDING_MODEL });
  const result = await model.embedContent(text);
  return result.embedding.values;
}

/**
 * Helper: Convert array to PostgreSQL vector literal
 */
function toVectorLiteral(values) {
  return `[${values.join(",")}]`;
}

exports.semanticSearch = async (req, res) => {
  try {
    const { query } = req.body;
    const userId = req.user.id;

    if (!query) {
      return res.status(400).json({ error: "Search query is required" });
    }

    // 1. Generate embedding for the search term
    const queryVector = await generateQueryEmbedding(query);

    // 2. Perform Vector Similarity Search
    const results = await sequelize.query(
      `
      SELECT 
        id, "fileName", category, summary, "createdAt",
        (embedding <=> CAST(:queryVector AS vector)) as distance
      FROM "Documents"
      WHERE "userId" = :userId
      ORDER BY distance ASC
      LIMIT 10;
      `,
      {
        replacements: {
          queryVector: toVectorLiteral(queryVector),
          userId: userId,
        },
        type: sequelize.QueryTypes.SELECT,
      },
    );

    // 3. Filter results
    // 0.6 is a good threshold, but for demo purposes,
    // you might want to show everything and just sort by distance.
    const filteredResults = results.filter((doc) => doc.distance < 0.6);

    res.json({
      success: true,
      count: filteredResults.length,
      results: filteredResults,
    });
  } catch (error) {
    console.error("Semantic Search Error:", error);
    res.status(500).json({ error: "Search failed", details: error.message });
  }
};
