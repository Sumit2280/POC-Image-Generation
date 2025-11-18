import { GoogleGenAI } from "@google/genai";

/**
 * Validates whether a prompt is related to jewelry using Google Gemini
 *
 * @param prompt The user's prompt to validate
 * @returns Promise<boolean> True if the prompt is related to jewelry
 */
export async function validateWithGemini(prompt: string): Promise<boolean> {
  try {
    // Initialize the Gemini API
    const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENAI_API_KEY! });

    // Create a prompt to validate if content is jewelry-related
    const validationPrompt = `
      You are a content validator that determines if a prompt is related to jewelry.
      
      Prompt: ${prompt}
      
      Is this prompt primarily about jewelry or jewelry-related items?
      Answer with only "YES" or "NO".
    `;

    // Use the gemini-2.5-flash model for validation
    const result = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ text: validationPrompt }],
    });

    // Extract the response text and check if it's "YES"
    const responseText =
      result.candidates?.[0]?.content?.parts?.[0]?.text || "";
    return responseText.trim().toUpperCase() === "YES";
  } catch (error) {
    console.error("Error validating prompt with Gemini:", error);
    // Default to false if there's an error
    return false;
  }
}
