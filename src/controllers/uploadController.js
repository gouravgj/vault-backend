const PDFParser = require("pdf2json");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const Document = require("../models/document");
const crypto = require("crypto");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Extracts text from a PDF Buffer
 */
async function extractTextFromPDF(buffer) {
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser();
    pdfParser.on("pdfParser_dataReady", (pdfData) => {
      const text = pdfData.Pages.map((page) =>
        page.Texts.map((t) => {
          try {
            return decodeURIComponent(t.R[0].T);
          } catch {
            return t.R[0].T;
          }
        }).join(" "),
      ).join("\n");
      resolve(text);
    });
    pdfParser.on("pdfParser_dataError", (err) => {
      reject(new Error("PDF Parsing Error"));
    });
    pdfParser.parseBuffer(buffer);
  });
}

exports.uploadAndProcess = async (req, res) => {
  try {
    // 1. Validation
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const userId = req.user.id;
    const originalName = req.file.originalname;

    // --- DUPLICATE CONTENT CHECK ---
    const fileHash = crypto
      .createHash("md5")
      .update(req.file.buffer)
      .digest("hex");
    const existingByHash = await Document.findOne({
      where: { userId, fileHash },
    });

    if (existingByHash) {
      return res.status(409).json({
        error: "Duplicate File",
        message: "This exact document already exists in your vault.",
        documentId: existingByHash.id, // Useful for your redirection logic
      });
    }

    // --- FILENAME VERSIONING ---
    const sameNameCount = await Document.count({
      where: { userId, fileName: originalName },
    });
    let finalFileName = originalName;

    if (sameNameCount > 0) {
      const extension = originalName.split(".").pop();
      const baseName = originalName
        .replace(`.${extension}`, "")
        .replace(/[\s\(\)v]+$/, "")
        .trim();
      finalFileName = `${baseName} (v${sameNameCount + 1}).${extension}`;
    }

    // 2. Extract Text
    const extractedText = await extractTextFromPDF(req.file.buffer);
    if (!extractedText || extractedText.trim().length === 0) {
      throw new Error("PDF content is empty or unreadable");
    }

    // 3. Generate Embedding (Using stable model and fixed variable naming)
    const embeddingModel = genAI.getGenerativeModel({
      model: "gemini-embedding-2",
    });
    const embeddingResult = await embeddingModel.embedContent(
      extractedText.substring(0, 4000),
    );
    const embeddingVector = embeddingResult.embedding.values;

    // 4. AI Analysis via Gemini
    const model = genAI.getGenerativeModel({
      model: "gemini-3.1-flash-lite-preview",
    }); // Using stable flash model
    const prompt = `
      Analyze this document text. 
      1. Classify into: ID, Finance, Medical, Education, or Other.
      2. Provide a 2-sentence summary.
      Return ONLY a JSON object: {"category": "category_name", "summary": "summary_text"}
      
      Text: ${extractedText.substring(0, 4000)}
    `;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const cleanJson = responseText.replace(/```json|```/g, "").trim();
    const aiOutput = JSON.parse(cleanJson);

    // 5. Save to PostgreSQL
    const newDoc = await Document.create({
      fileName: finalFileName,
      fileData: req.file.buffer,
      fileHash: fileHash,
      userId: userId,
      category: aiOutput.category,
      extractedText: encodeURIComponent(extractedText.trim()),
      summary: aiOutput.summary,
      embedding: embeddingVector,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
    });

    console.log(`>>> Successfully Saved: ${newDoc.fileName}`);

    const responseDoc = newDoc.toJSON();
    delete responseDoc.fileData;

    return res.status(201).json({ message: "Success", document: responseDoc });
  } catch (error) {
    console.error(">>> Processing Error:", error);
    return res.status(500).json({
      error: "Processing failed",
      details: error.message,
    });
  }
};
