# Todo App with Jewelry Image Generation Guardrails

This Next.js application demonstrates how to implement guardrails to restrict image generation to jewelry-related prompts only.

## Features

- Todo application with full CRUD functionality
- Chat interface with Gemini AI
- **Jewelry-specific image generation** with guardrails that only allow jewelry-related prompts
- Image watermarking capabilities

## Jewelry Image Generation Guardrails

The application includes a specialized guardrails system for the image generation feature that:

1. Only allows jewelry-related prompts
2. Blocks all non-jewelry prompts with helpful error messages
3. Provides example jewelry prompts for users

## How the Jewelry Guardrails Work

The jewelry-specific guardrails are implemented in two key files:

1. **`lib/guardrails.ts`**: Contains the core `PromptGuardrails` class that handles pattern matching logic
2. **`app/api/generate-image/route.ts`**: Implements jewelry-specific patterns and validation

The system works by:

- Using word boundary-aware regular expressions to detect explicit jewelry terms
- Checking if the prompt contains terms related to jewelry items, materials, or crafting
- Performing contextual analysis for non-jewelry terms to ensure they appear in a jewelry context
- Rejecting prompts that don't explicitly focus on jewelry

## Image Generation Interface

The image generation page provides:

- Example jewelry prompts with a refresh button
- Clear instructions about allowed content
- Visual error messages when non-jewelry prompts are blocked
- Image preview functionality

### Allowed Jewelry Patterns

The system specifically checks for jewelry-related terms including:

- Jewelry items: rings, necklaces, bracelets, earrings, pendants, brooches, etc.
- Materials: gold, silver, platinum, diamonds, emeralds, rubies, sapphires, pearls, etc.
- Jewelry styles: fine jewelry, costume jewelry, vintage, modern, statement pieces, etc.
- Crafting terms: gemstones, faceted, carat, settings, filigree, etc.

## API Usage

When making requests to the `/api/generate-image` endpoint for jewelry image generation:

```typescript
// Example API request for jewelry image generation
const formData = new FormData();
formData.append('prompt', 'Diamond necklace with emerald pendants');
// Optionally add image files for reference
if (imageFile) {
  formData.append('images', imageFile);
}

fetch("/api/generate-image", {
  method: "POST",
  body: formData
})
```

If the prompt doesn't contain jewelry-related terms, the API will return an error response:
```json
{
  "error": "I can only generate images related to jewelry. Please include explicit jewelry-related terms in your prompt such as necklaces, rings, bracelets, or gemstones.",
  "blocked": true
}
```

## Implementation Details

The jewelry guardrails implementation includes:

1. **Pattern Matching**: Uses JavaScript regex with word boundaries (`\b`) to precisely match jewelry terms and prevent false positives.

2. **Contextual Analysis**: When non-jewelry terms appear in a prompt, the system checks if they're used in a jewelry context by examining nearby words.

3. **Two-Level Filtering**:
   - First checks for the presence of explicit jewelry terms
   - Then ensures any non-jewelry terms appear in a proper jewelry context

4. **Helpful Examples**: The UI provides sample prompts that demonstrate successful jewelry-related queries.

## Getting Started

1. Clone the repository
2. Install dependencies: `npm install`
3. Set up environment variables (see `.env.example`)
4. Run the development server: `npm run dev`
5. Open [http://localhost:3000](http://localhost:3000) to see the application

## License

MIT
