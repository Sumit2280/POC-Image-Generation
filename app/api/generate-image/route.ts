import { NextResponse } from "next/server";
import { GoogleGenAI, Modality } from "@google/genai";
import { validateWithLangChainGuardrails } from "../../../utils/langchainGuardrail";
import { AspectRatio, GeneratedImage } from "../../types";
import { MODEL_IMAGEN, MODEL_EDIT } from "../../constants";

export const runtime = "nodejs";
export const bodySizeLimit = "10mb";
export const dynamic = "force-dynamic";

// Helper to convert File to Base64 string in Node.js environment
const fileToBase64 = async (file: File): Promise<string> => {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  return buffer.toString("base64");
};

const generateId = () => Math.random().toString(36).substring(2, 15);

// Distinct style modifiers to ensure variations look different
const VARIATION_MODIFIERS = [
  "ensure high fidelity and sharp details",
  "apply cinematic lighting and atmosphere",
  "emphasize artistic composition and vibrant tones",
  "focus on soft, elegant aesthetics",
];

export const generateImages = async (
  prompt: string,
  referenceImages: File[],
  aspectRatio: AspectRatio = "1:1",
  batchSize: number = 4
): Promise<GeneratedImage[]> => {
  if (!process.env.GOOGLE_GENAI_API_KEY) {
    throw new Error(
      "API Key is missing. Please check your environment configuration."
    );
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENAI_API_KEY });

  try {
    if (referenceImages.length > 0) {
      // Mode: Reference Image(s) + Prompt (Editing/Variation)
      // Uses gemini-2.5-flash-image

      // Ensure prompt is not empty or too generic
      const finalPrompt =
        prompt && prompt.trim().length > 0
          ? prompt
          : "Generate a high-quality creative variation based on the reference images";

      console.log(
        `generating with nano banana model using ${referenceImages.length} reference image(s)`
      );

      // Process only up to 3 reference images
      const imagesToProcess = referenceImages;

      // Convert all images to base64
      const processedImages = await Promise.all(
        imagesToProcess.map(async (img) => {
          const base64 = await fileToBase64(img);
          return {
            data: base64,
            mimeType: img.type || "image/png",
          };
        })
      );

      // Create variations in a single request with all reference images combined
      // This will cause the model to blend features from all the reference images

      // Create an array to hold our generation promises
      const promises = Array(batchSize)
        .fill(null)
        .map(async (_, index) => {
          // Generate a unique seed for each variation
          const randomSeed = Math.floor(Math.random() * 2147483647);

          // Use a different modifier for each variation to increase diversity (cycle through modifiers if needed)
          const modifierIndex = index % VARIATION_MODIFIERS.length;
          const variedPrompt = `${finalPrompt}. ${VARIATION_MODIFIERS[modifierIndex]}`;

          // Create parts array with all reference images plus the text prompt
          const parts = [];

          // Add all reference images to the parts array
          for (const { data, mimeType } of processedImages) {
            parts.push({
              inlineData: {
                data,
                mimeType,
              },
            });
          }

          // Add the text prompt as the final part
          parts.push({
            text: variedPrompt,
          });

          const response = await ai.models.generateContent({
            model: MODEL_EDIT,
            contents: {
              parts,
            },
            config: {
              responseModalities: [Modality.IMAGE],
              temperature: 1.0, // Increase temperature for more creativity/randomness
              seed: randomSeed, // Use unique seed for each generation
            },
          });

          const candidate = response.candidates?.[0];
          const part = candidate?.content?.parts?.[0];

          // Check for valid image data
          if (part && part.inlineData && part.inlineData.data) {
            return {
              url: `data:image/png;base64,${part.inlineData.data}`,
              success: true,
            };
          }

          // Return error info if the generation failed
          return {
            success: false,
            error: part?.text || candidate?.finishReason || "No image data",
          };
        });

      // Wait for all generation promises to complete
      const results = await Promise.all(promises);

      // Filter successful results
      const imageUrls = results
        .filter((result) => result.success)
        .map((result) => result.url as string);

      // If we didn't get any successful generations, throw an error
      if (imageUrls.length === 0) {
        throw new Error(
          "No images were generated successfully from reference images."
        );
      }

      // Return the generated images
      return imageUrls.map((url) => ({
        id: generateId(),
        url,
        prompt: finalPrompt,
        timestamp: Date.now(),
      }));
    } else {
      // Mode: Text to Image (Generation)
      // Uses imagen-4.0-generate-001
      console.log("generating with imagen model");
      const response = await ai.models.generateImages({
        model: MODEL_IMAGEN,
        prompt: prompt,
        config: {
          numberOfImages: batchSize,
          outputMimeType: "image/jpeg",
          aspectRatio: aspectRatio,
        },
      });

      if (!response.generatedImages || response.generatedImages.length === 0) {
        throw new Error("No images were generated.");
      }

      return response.generatedImages.map((img) => ({
        id: generateId(),
        url: `data:image/jpeg;base64,${img.image?.imageBytes || ""}`,
        prompt,
        timestamp: Date.now(),
      }));
    }
  } catch (error: unknown) {
    console.error("Gemini API Error:", error);
    let message =
      error instanceof Error ? error.message : "Failed to generate images.";
    if (message.includes("No image data")) {
      message =
        "The model could not generate an image. Try a different prompt or reference image.";
    }
    throw new Error(message);
  }
};

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const prompt = formData.get("prompt") as string;
    const aspectRatio = (formData.get("aspectRatio") as AspectRatio) || "1:1";
    const batchSizeParam = formData.get("batch_size") as string | null;
    const batchSize = batchSizeParam ? parseInt(batchSizeParam, 10) : 4;

    // Handle multiple reference images
    const referenceImageFiles: File[] = [];

    // Check if there's a single reference image
    const singleReferenceImage = formData.get("referenceImage") as File | null;
    if (singleReferenceImage) {
      referenceImageFiles.push(singleReferenceImage);
    }

    // Check if there are multiple reference images
    for (let i = 0; i < 3; i++) {
      // Support up to 3 images
      const refImage = formData.get(`referenceImage${i}`) as File | null;
      if (refImage) {
        referenceImageFiles.push(refImage);
      }
    }

    if (!prompt) {
      return NextResponse.json({ error: "Missing prompt" }, { status: 400 });
    }

    // Use LangChain guardrails to validate if the prompt is related to jewelry
    const validation = await validateWithLangChainGuardrails(prompt);

    // If the prompt isn't valid (not jewelry-related), reject it
    if (!validation.valid) {
      return NextResponse.json(
        {
          error:
            validation.reason ||
            "I can only generate images related to jewelry. Please include jewelry-related terms in your prompt such as necklaces, rings, bracelets, or gemstones.",
          blocked: true,
        },
        { status: 400 }
      );
    }

    // Generate images using the helper function
    const generatedImages = await generateImages(
      prompt,
      referenceImageFiles,
      aspectRatio,
      batchSize
    );

    return NextResponse.json({ images: generatedImages });
  } catch (err: unknown) {
    console.error("Error generating image:", err);
    const errorMessage =
      err instanceof Error ? err.message : "Unknown error occurred";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
