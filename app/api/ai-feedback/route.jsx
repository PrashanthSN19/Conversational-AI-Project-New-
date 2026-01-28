import OpenAI from "openai";
import { FEEDBACK_PROMPT } from "@/services/Constants";
import { NextResponse } from "next/server";

export async function POST(req) {
    const { conversation } = await req.json();
    console.log(typeof conversation);
    const FINAL_PROMPT = FEEDBACK_PROMPT.replace("{{conversation}}", JSON.stringify(conversation));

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
            max_tokens: 2000, // Limit tokens to avoid "insufficient credits" error
        })
        console.log(completion?.choices[0]?.message)

        // Wrap response to match frontend expectation { content: ... }
        const message = completion?.choices[0]?.message;
        const content = message?.content || message?.Content || message;

        return NextResponse.json({ content });
    } catch (e) {
        console.error("AI Feedback API Error:", e);
        return NextResponse.json(
            { error: e.message || "Internal Server Error", details: e },
            { status: 500 }
        );
    }
}