import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { Chat } from "@google/genai";

export const runtime = "nodejs";
export const bodySizeLimit = "10mb";
export const dynamic = "force-dynamic";

// Store chat sessions in memory (in a real app, use a database)
interface ChatSession {
  history: Array<{
    role: string;
    parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>;
  }>; 
  chat: Chat;
}

const chatSessions: Record<string, ChatSession> = {};

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { message, sessionId, images } = body;

    if (!message) {
      return NextResponse.json(
        { error: "Missing message" },
        { status: 400 }
      );
    }


    const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENAI_API_KEY! });
    
    // Create or get chat session
    if (!chatSessions[sessionId]) {
      const chat = ai.chats.create({
        model: "gemini-2.5-flash",
        history: []
      });
      
      chatSessions[sessionId] = { 
        history: [],
        chat
      };
    }
    
    const { chat } = chatSessions[sessionId];
    
    // Handle message with optional images
    let messageContent: string | Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = message;
    
    // If there are images, create a multimodal message
    if (images && images.length > 0) {
      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [{ text: message }];
      
      for (const imageBase64 of images) {
        // Extract MIME type and base64 data
        const [mimeTypeWithPrefix, base64Data] = imageBase64.split(',');
        const mimeType = mimeTypeWithPrefix.split(':')[1].split(';')[0];
        
        parts.push({
          inlineData: {
            mimeType,
            data: base64Data
          }
        });
      }
      
      messageContent = parts;
    }
    
    // Send message to chat
    const result = await chat.sendMessage({
      message: messageContent
    });

    // Add to history
    chatSessions[sessionId].history.push({
      role: "user",
      parts: Array.isArray(messageContent) 
        ? messageContent 
        : [{ text: messageContent }]
    });
    
    chatSessions[sessionId].history.push({
      role: "model",
      parts: [{ text: result.text || "" }]
    });

    return NextResponse.json({
      text: result.text,
      sessionId
    });
    
  } catch (err: unknown) {
    console.error("Error in chat API:", err);
    const errorMessage = err instanceof Error ? err.message : "Unknown error occurred";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
