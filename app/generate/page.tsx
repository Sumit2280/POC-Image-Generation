"use client";
import { useState, useRef } from "react";
import { AspectRatio, GeneratedImage } from "../types";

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
  const [referenceImages, setReferenceImages] = useState<File[]>([]);
  const [prompt, setPrompt] = useState("");
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("1:1");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedImagesForReference, setSelectedImagesForReference] = useState<string[]>([]);
  const [showMaxImagesWarning, setShowMaxImagesWarning] = useState(false);
  const [randomExample, setRandomExample] = useState(() => {
    const randomIndex = Math.floor(
      Math.random() * ALLOWED_JEWELRY_EXAMPLES.length
    );
    return ALLOWED_JEWELRY_EXAMPLES[randomIndex];
  });

  // Convert a data URL to a File object
  const dataURLtoFile = (dataUrl: string, filename: string): File => {
    const arr = dataUrl.split(',');
    const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
  };

  // Handle image selection from generated images
  const handleImageSelect = (imageUrl: string) => {
    // Check if we already have 3 reference images
    if (selectedImagesForReference.length >= 3 && !selectedImagesForReference.includes(imageUrl)) {
      setShowMaxImagesWarning(true);
      setTimeout(() => setShowMaxImagesWarning(false), 3000);
      return;
    }
    
    // If already selected, remove it
    if (selectedImagesForReference.includes(imageUrl)) {
      // Find the index in the referenceImages array
      const index = selectedImagesForReference.indexOf(imageUrl);
      
      // Create a copy of the arrays and remove the item
      const newSelectedImages = [...selectedImagesForReference];
      const newReferenceImages = [...referenceImages];
      
      newSelectedImages.splice(index, 1);
      newReferenceImages.splice(index, 1);
      
      setSelectedImagesForReference(newSelectedImages);
      setReferenceImages(newReferenceImages);
    } else {
      // Convert data URL to File with a static filename instead of using Date.now() in render
      const selectedImageFile = dataURLtoFile(imageUrl, `selected-image-${selectedImagesForReference.length + 1}.png`);
      
      // Add to reference images
      setReferenceImages([...referenceImages, selectedImageFile]);
      setSelectedImagesForReference([...selectedImagesForReference, imageUrl]);
    }
  };

  // Handle regeneration with the same prompt
  const handleRegenerate = async () => {
    await generateImagesWithPrompt(prompt);
  };

  // Clear all selected reference images
  const clearAllSelectedReferences = () => {
    setReferenceImages([]);
    setSelectedImagesForReference([]);
  };
  
  // Remove a specific reference image
  const removeReferenceImage = (index: number) => {
    const newReferenceImages = [...referenceImages];
    const newSelectedImages = [...selectedImagesForReference];
    
    newReferenceImages.splice(index, 1);
    newSelectedImages.splice(index, 1);
    
    setReferenceImages(newReferenceImages);
    setSelectedImagesForReference(newSelectedImages);
  };

  // Common function for image generation
  const generateImagesWithPrompt = async (promptText: string, refImages: File[] = referenceImages) => {
    if (!promptText) return alert("Please provide a prompt.");

    setLoading(true);
    setGeneratedImages([]);
    setError(null);

    const formData = new FormData();
    
    // Add reference images if selected (up to 3)
    if (refImages.length > 0) {
      // If there's only one image, use the original parameter name for backward compatibility
      if (refImages.length === 1) {
        formData.append("referenceImage", refImages[0]);
      } else {
        // Append each image with its own index
        refImages.slice(0, 3).forEach((image, index) => {
          formData.append(`referenceImage${index}`, image);
        });
      }
    }
    
    formData.append("prompt", promptText);
    formData.append("aspectRatio", aspectRatio);

    const res = await fetch("/api/generate-image", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    setLoading(false);

    if (data.images) {
      setGeneratedImages(data.images);
    } else if (data.blocked) {
      // Handle guardrails blocking the prompt
      setError(data.error || "This prompt was blocked by guardrails.");
    } else {
      setError(data.error || "Error generating image");
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await generateImagesWithPrompt(prompt);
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
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium">
              Reference Images (Optional, up to 3):
            </label>
            {selectedImagesForReference.length > 0 && (
              <button 
                onClick={clearAllSelectedReferences}
                className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded hover:bg-red-200"
              >
                Clear All
              </button>
            )}
          </div>
          
          {selectedImagesForReference.length === 0 ? (
            <>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    // Limit to 3 files
                    const filesToAdd = Array.from(e.target.files).slice(0, 3);
                    setReferenceImages(filesToAdd);
                    
                    // Show warning if user tried to select more than 3 files
                    if (e.target.files.length > 3) {
                      setShowMaxImagesWarning(true);
                      setTimeout(() => setShowMaxImagesWarning(false), 3000);
                    }
                  } else {
                    setReferenceImages([]);
                  }
                }}
              />
              {referenceImages.length > 0 && selectedImagesForReference.length === 0 && (
                <p className="text-sm text-gray-600">
                  Selected: {referenceImages.map(img => img.name).join(", ")}
                </p>
              )}
            </>
          ) : (
            <div className="border rounded p-2">
              <div className="flex flex-col gap-2">
                {selectedImagesForReference.map((imageUrl, index) => (
                  <div key={index} className="flex flex-col">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium text-blue-600">Reference Image {index + 1}</p>
                      <button 
                        onClick={() => removeReferenceImage(index)}
                        className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded hover:bg-red-200"
                      >
                        Remove
                      </button>
                    </div>
                    <img 
                      src={imageUrl} 
                      alt={`Reference image ${index + 1}`}
                      className="w-full h-24 object-contain border rounded"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {showMaxImagesWarning && (
            <p className="text-xs text-amber-600 mt-1">
              Maximum of 3 reference images allowed. Only the first 3 will be used.
            </p>
          )}
        </div>

        {/* <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">
            Aspect Ratio:
          </label>
          <select
            className="border rounded p-2"
            value={aspectRatio}
            onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
          >
            <option value="1:1">Square (1:1)</option>
            <option value="16:9">Landscape (16:9)</option>
            <option value="9:16">Portrait (9:16)</option>
            <option value="4:3">Standard (4:3)</option>
            <option value="3:4">Portrait (3:4)</option>
          </select>
        </div> */}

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

      {generatedImages.length > 0 && (
        <div className="mt-6 w-full max-w-2xl">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-medium">Generated Jewelry Images:</h2>
            <button
              onClick={handleRegenerate}
              disabled={loading}
              className="bg-green-600 text-white px-3 py-1 rounded text-sm disabled:opacity-50"
            >
              {loading ? "Regenerating..." : "Regenerate"}
            </button>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            {generatedImages.map((image) => (
              <div key={image.id} className="flex flex-col gap-1 relative group">
                <img
                  src={image.url}
                  alt={`Generated jewelry: ${image.prompt}`}
                  className={`w-full rounded shadow cursor-pointer transition-all duration-200 ${
                    selectedImagesForReference.includes(image.url) 
                      ? 'ring-2 ring-blue-500 opacity-90' 
                      : 'group-hover:opacity-90'
                  }`}
                />
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200">
                  <button 
                    className={`${
                      selectedImagesForReference.includes(image.url) 
                        ? 'bg-green-600' 
                        : selectedImagesForReference.length >= 3 ? 'bg-gray-600' : 'bg-blue-600'
                    } text-white px-3 py-2 rounded text-sm`}
                    onClick={() => handleImageSelect(image.url)}
                    disabled={selectedImagesForReference.length >= 3 && !selectedImagesForReference.includes(image.url)}
                  >
                    {selectedImagesForReference.includes(image.url) 
                      ? 'Remove Reference' 
                      : selectedImagesForReference.length >= 3 ? 'Max References' : 'Use as Reference'
                    }
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      

    </main>
  );
}
