"use client";
import { useState } from "react";

const ALLOWED_JEWELRY_EXAMPLES = [
  "Diamond necklace with emerald pendants in white gold setting",
  "Vintage art deco sapphire ring with filigree details",
  "Pearl earrings with platinum accents for bridal jewelry",
  "Handcrafted silver bracelet with turquoise inlay",
  "Ruby and diamond tiara in rose gold setting",
  "Modern minimalist gold chain with geometric pendant",
  "Antique Victorian brooch with amethyst gemstones",
  "Statement chandelier earrings with opals and diamonds",
  "Men's wedding band with brushed platinum and small diamonds",
  "Delicate anklet with pearl and jade charms",
];

export default function HomePage() {
  const [images, setImages] = useState<File[]>([]);
  const [prompt, setPrompt] = useState("");
  const [output, setOutput] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [randomExample, setRandomExample] = useState(() => {
    const randomIndex = Math.floor(
      Math.random() * ALLOWED_JEWELRY_EXAMPLES.length
    );
    return ALLOWED_JEWELRY_EXAMPLES[randomIndex];
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt) return alert("Please provide a prompt.");

    setLoading(true);
    setOutput(null);
    setError(null);

    const formData = new FormData();
    // Add all selected images to the form data
    images.forEach((image) => {
      formData.append("images", image);
    });
    formData.append("prompt", prompt);

    const res = await fetch("/api/generate-image", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    setLoading(false);

    if (data.image) {
      setOutput(data.image);
    } else if (data.blocked) {
      // Handle guardrails blocking the prompt
      setError(data.error || "This prompt was blocked by guardrails.");
    } else {
      setError(data.error || "Error generating image");
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6">
      <h1 className="text-2xl font-semibold mb-2">
        Jewelry Image Generator 💍
      </h1>
      <p className="text-gray-600 mb-6 text-center">
        This image generator only accepts jewelry-related prompts due to
        guardrails restrictions.
      </p>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 w-full max-w-md border p-4 rounded"
      >
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">
            Upload Images (Optional):
          </label>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              if (e.target.files) {
                setImages(Array.from(e.target.files));
              }
            }}
          />
          {images.length > 0 && (
            <p className="text-sm text-gray-600">
              {images.length} {images.length === 1 ? "image" : "images"}{" "}
              selected
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center gap-2 mb-2">
            <textarea
              className="border rounded p-2 w-full"
              placeholder={`Try: "${randomExample}"`}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => {
                const randomIndex = Math.floor(
                  Math.random() * ALLOWED_JEWELRY_EXAMPLES.length
                );
                const example = ALLOWED_JEWELRY_EXAMPLES[randomIndex];
                setRandomExample(example);
                setPrompt(example);
              }}
              className="bg-gray-200 p-2 rounded h-full"
              title="Get random robot prompt example"
            >
              🔄
            </button>
          </div>
          <p className="text-xs text-gray-500">
            Only jewelry-related prompts are allowed (rings, necklaces,
            gemstones, etc.)
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-blue-600 text-white py-2 rounded disabled:opacity-50"
        >
          {loading ? "Generating..." : "Generate Image"}
        </button>
      </form>

      {error && (
        <div className="mt-6 p-4 bg-red-100 text-red-800 rounded max-w-md">
          <h2 className="text-lg font-medium mb-2">Error:</h2>
          <p>{error}</p>
        </div>
      )}

      {output && (
        <div className="mt-6">
          <h2 className="text-lg font-medium mb-2">Generated Jewelry Image:</h2>
          <img
            src={output}
            alt="Generated jewelry"
            className="max-w-md rounded shadow"
          />
        </div>
      )}
    </main>
  );
}
