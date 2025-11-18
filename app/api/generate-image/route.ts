import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { validateWithGemini } from "../../../utils/langchainGuardrail";

export const runtime = "nodejs";
export const bodySizeLimit = "10mb";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const images = formData.getAll("images") as File[];
    const prompt = formData.get("prompt") as string;

    if (!prompt) {
      return NextResponse.json({ error: "Missing prompt" }, { status: 400 });
    }

    // Use Gemini model to validate if the prompt is related to jewelry
    const isJewelryRelated = await validateWithGemini(prompt);

    // If the prompt isn't related to jewelry, reject it
    if (!isJewelryRelated) {
      return NextResponse.json(
        {
          error:
            "I can only generate images related to jewelry. Please include jewelry-related terms in your prompt such as necklaces, rings, bracelets, or gemstones.",
          blocked: true,
        },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENAI_API_KEY! });

    // Start with the text prompt
    const contents: {
      text?: string;
      inlineData?: {
        mimeType: string;
        data: string;
      };
    }[] = [{ text: prompt }];

    // Add images if available
    if (images.length > 0) {
      for (const image of images) {
        const bytes = Buffer.from(await image.arrayBuffer());
        const base64Image = bytes.toString("base64");

        contents.push({
          inlineData: {
            mimeType: image.type,
            data: base64Image,
          },
        });
      }
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents,
      // config: {
      //   candidateCount: 2, //tenp
      // },
    });

    console.log("response", response);

    // ✅ Extract image from correct path
    const imageData = response?.candidates?.[0]?.content?.parts?.find(
      (p) => p.inlineData?.data
    )?.inlineData?.data;

    if (imageData) {
      return NextResponse.json({
        image: `data:image/png;base64,${imageData}`,
      });
    }

    return NextResponse.json({ error: "No image generated" }, { status: 500 });
  } catch (err: unknown) {
    console.error("Error generating image:", err);
    const errorMessage =
      err instanceof Error ? err.message : "Unknown error occurred";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
