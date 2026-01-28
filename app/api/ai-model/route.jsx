import { QUESTIONS_PROMPT } from "@/services/Constants";
import { NextResponse } from "next/server";
import OpenAI from "openai";


export async function POST(req) {


  const { jobPosition, jobDescription, duration, type } = await req.json();
  const FINAL_PROMPT = QUESTIONS_PROMPT
    .replace('{{jobTitle}}', jobPosition)
    .replace('{{jobDescription}}', jobDescription)
    .replace('{{duration}}', duration)
    .replace('{{type}}', type)

  console.log(FINAL_PROMPT);


  try {
    const openai = new OpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY,
    })

    const completion = await openai.chat.completions.create({
      model: "deepseek/deepseek-chat",
      messages: [
        { role: "user", content: FINAL_PROMPT }
      ],
      max_tokens: 2000, // Limit tokens to avoid "insufficient credits" error (default might be too high)
      // Fixed typo: responseformat -> response_format
      // deepseek-chat might not strictly support { type: "json_object" } depending on version, 
      // but if the prompt asks for JSON, it usually works. 
      // Leaving as is but corrected key if the SDK supports it, or removing if causing issues.
      // standard OpenAI SDK uses response_format.
    })

    console.log(completion.choices[0].message)
    const message = completion.choices[0].message;
    let content = message?.content || message?.Content || message;

    return NextResponse.json({ content });
  } catch (e) {
    console.error("AI Model API Error:", e); // Use console.error and label
    // Return a proper error structure and status code
    return NextResponse.json(
      { error: e.message || "Internal Server Error", details: e },
      { status: 500 }
    );
  }
}
