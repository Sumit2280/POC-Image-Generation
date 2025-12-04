import { ChatPromptTemplate } from "@langchain/core/prompts";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { StringOutputParser } from "@langchain/core/output_parsers";

/**
 * Use LangChain guardrails to validate if a prompt is jewelry-related and block irrelevant prompts
 * This implementation uses LangChain's pipeline approach for content moderation
 *
 * @param prompt The user's prompt to validate
 * @returns Promise<{valid: boolean, reason: string}> Validation result and reason
 */
export async function validateWithLangChainGuardrails(
  prompt: string
): Promise<{ valid: boolean; reason: string }> {
  try {
    console.log("=== LangChain Guardrail Check ===");
    console.log("Input Prompt:", prompt);

    // Use LangChain LLM for jewelry validation
    const llm = new ChatGoogleGenerativeAI({
      apiKey: process.env.GOOGLE_GENAI_API_KEY,
      model: "gemini-2.5-flash",
      temperature: 0,
    });

    const promptTemplate = ChatPromptTemplate.fromTemplate(
      `Is this prompt about jewelry? Answer only YES or NO: {prompt}`
    );

    const chain = promptTemplate.pipe(llm).pipe(new StringOutputParser());

    const response = await chain.invoke({ prompt });
    console.log("LLM Response:", response);

    const isJewelryRelated = response.trim().toUpperCase().includes("YES");

    console.log("Final Decision:", isJewelryRelated ? "ALLOW" : "BLOCK");
    console.log("=================================");

    if (!isJewelryRelated) {
      return {
        valid: false,
        reason:
          "This prompt doesn't appear to be jewelry-related. Please include jewelry terms like rings, necklaces, diamonds, gold, etc.",
      };
    }

    return {
      valid: true,
      reason: "Prompt validated as jewelry-related by LangChain guardrails",
    };
  } catch (error) {
    console.error("Error with guardrails:", error);
    // On error, be permissive and allow the prompt
    console.log("Error occurred, allowing prompt by default");
    return {
      valid: true,
      reason: "Validation error - allowing prompt",
    };
  }
}
