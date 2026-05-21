// ADD THIS AT THE TOP
const Document = require("../models/document");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
exports.chatWithDocument = async (req, res) => {
  try {
    const { message } = req.body;
    const { id } = req.params;

    // 1. Fetch from DB
    const doc = await Document.findByPk(id);

    if (!doc) return res.status(404).json({ error: "Document not found" });

    // 2. CRITICAL DEBUG: Check if text actually exists in the object
    const rawContent = doc.extractedText
      ? decodeURIComponent(doc.extractedText)
      : null;

    console.log(`>>> Chat Request for ID: ${id}`);
    console.log(
      `>>> Content found in DB: ${rawContent ? rawContent.substring(0, 50) + "..." : "EMPTY/UNDEFINED"}`,
    );

    if (!rawContent || rawContent === "undefined") {
      return res.json({
        answer:
          "I can see the file, but the text hasn't been indexed yet. Please try re-uploading.",
      });
    }

    // 3. Call Gemini
    const model = genAI.getGenerativeModel({
      model: "gemini-3.1-flash-lite-preview",
    });
    const prompt = `
      You are an AI assistant for VaultApp. 
      Context from document: "${rawContent.substring(0, 5000)}"
      
      User Question: ${message}
      
      Answer clearly based only on the context provided.
    `;

    const result = await model.generateContent(prompt);
    res.json({ answer: result.response.text() });
  } catch (error) {
    console.error(">>> Chat Error:", error);
    res.status(500).json({ error: "Internal AI Error" });
  }
};


exports.deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // 1. Verify ownership before deleting
    const document = await Document.findOne({
      where: { id, userId }
    });

    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    // 2. Remove from PostgreSQL (This also clears the pgvector embedding)
    await document.destroy();

    res.json({ success: true, message: "Document deleted successfully" });
  } catch (error) {
    console.error("Delete Error:", error);
    res.status(500).json({ error: "Failed to delete document" });
  }
};