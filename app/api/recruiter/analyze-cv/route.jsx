import { RESUME_QUESTIONS_PROMPT } from "@/services/Constants";
import { NextResponse } from "next/server";
import OpenAI from "openai";
import mammoth from "mammoth";
import { createRequire } from "module";

async function extractTextFromPDF(buffer) {
  const require = createRequire(import.meta.url);
  const pdfParse = require("pdf-parse");
  const data = await pdfParse(buffer);
  return data.text || "";
}

export async function POST(req) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let extractedText = "";

    const fileName = file.name?.toLowerCase() || '';
    const fileType = file.type || '';

    if (fileType === "application/pdf" || fileName.endsWith('.pdf')) {
      extractedText = await extractTextFromPDF(buffer);
    } else if (
      fileType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      fileName.endsWith(".docx")
    ) {
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value;
    } else if (fileType === "application/msword" || fileName.endsWith(".doc")) {
      // Attempt basic text extraction for .doc files
      extractedText = buffer.toString('utf8').replace(/[^\x20-\x7E\n]/g, ' ').replace(/\s+/g, ' ');
    } else {
      return NextResponse.json({
        error: "Unsupported file type. Please upload PDF or DOCX."
      }, { status: 400 });
    }

    if (!extractedText || extractedText.trim().length < 50) {
      return NextResponse.json({
        error: "Could not extract enough text from the file. Please ensure the file is not scanned or image-based."
      }, { status: 400 });
    }

    const FINAL_PROMPT = RESUME_QUESTIONS_PROMPT.replace("{{resumeText}}", extractedText.slice(0, 8000));

    const openai = new OpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY,
    });

    const completion = await openai.chat.completions.create({
      model: "deepseek/deepseek-chat",
      messages: [{ role: "user", content: FINAL_PROMPT }],
      max_tokens: 2000,
    });

    const content = completion.choices[0].message.content;

    let parsedContent;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsedContent = JSON.parse(jsonMatch[0]);
      } else {
        parsedContent = { raw: content };
      }
    } catch (e) {
      parsedContent = { raw: content };
    }

    return NextResponse.json({ result: parsedContent });
  } catch (error) {
    console.error("Analyze CV API Error:", error);
    return NextResponse.json({
      error: "Failed to analyze CV",
      details: error.message
    }, { status: 500 });
  }
}
