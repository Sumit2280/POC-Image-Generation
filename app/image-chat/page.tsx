"use client";
import { useState, useRef, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";

interface ImageMessage {
  id: string;
  prompt: string;
  imageUrl?: string;
  referenceImages?: string[];
  isLoading?: boolean;
  error?: string;
}

export default function ImageChatPage() {
  const [sessionId, setSessionId] = useState<string>("");
  const [prompt, setPrompt] = useState("");
  const [imageHistory, setImageHistory] = useState<ImageMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [referenceImages, setReferenceImages] = useState<File[]>([]);
  const [referenceImagePreviews, setReferenceImagePreviews] = useState<
    string[]
  >([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Generate a session ID when the component mounts
    if (!sessionId) {
      setSessionId(uuidv4());
    }
  }, [sessionId]);

  useEffect(() => {
    // Scroll to bottom of messages
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [imageHistory]);

  // Handle reference image selection
  const handleReferenceImageChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setReferenceImages([...referenceImages, ...newFiles]);

      // Create object URLs for preview
      const newImageUrls = newFiles.map((file) => URL.createObjectURL(file));
      setReferenceImagePreviews([...referenceImagePreviews, ...newImageUrls]);
    }
  };

  // Remove reference image
  const removeReferenceImage = (index: number) => {
    setReferenceImages(referenceImages.filter((_, i) => i !== index));

    // Revoke the URL to prevent memory leaks
    URL.revokeObjectURL(referenceImagePreviews[index]);
    setReferenceImagePreviews(
      referenceImagePreviews.filter((_, i) => i !== index)
    );
  };

  // Generate a new image based on prompt and optionally a previous image
  const generateImage = async (
    promptText: string,
    previousImageId?: string
  ) => {
    if (!promptText.trim()) return;

    // Create a placeholder for the loading state
    const newImageMessage: ImageMessage = {
      id: uuidv4(),
      prompt: promptText,
      referenceImages: [...referenceImagePreviews],
      isLoading: true,
    };

    setImageHistory((prev) => [...prev, newImageMessage]);
    setLoading(true);
    setPrompt("");

    try {
      const formData = new FormData();
      formData.append("prompt", promptText);

      // If we have a previous image to iterate on, add it
      if (previousImageId) {
        const previousImage = imageHistory.find(
          (img) => img.id === previousImageId
        );
        if (previousImage?.imageUrl) {
          // Convert data URL to blob
          const response = await fetch(previousImage.imageUrl);
          const blob = await response.blob();
          formData.append("images", blob);
        }
      }

      // Add any reference images
      for (const refImage of referenceImages) {
        formData.append("images", refImage);
      }

      const response = await fetch("/api/generate-image", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      // Update the image history with the generated image
      setImageHistory((prev) =>
        prev.map((item) =>
          item.id === newImageMessage.id
            ? { ...item, imageUrl: data.image, isLoading: false }
            : item
        )
      );
    } catch (error) {
      console.error("Error generating image:", error);
      // Update with error
      setImageHistory((prev) =>
        prev.map((item) =>
          item.id === newImageMessage.id
            ? {
                ...item,
                isLoading: false,
                error:
                  error instanceof Error
                    ? error.message
                    : "Failed to generate image",
              }
            : item
        )
      );
    } finally {
      setLoading(false);
      // Clear reference images after generation
      setReferenceImages([]);
      setReferenceImagePreviews([]);
      // Reset the current iteration image id
      setCurrentIterationImageId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent, previousImageId?: string) => {
    e.preventDefault();
    await generateImage(prompt, previousImageId);
  };

  // Keep track of which image we're currently iterating on
  const [currentIterationImageId, setCurrentIterationImageId] = useState<
    string | null
  >(null);

  const handleIterateOnImage = (imageId: string) => {
    // Just set the current iteration image ID and clear the prompt
    setCurrentIterationImageId(imageId);
    setPrompt("");
    // Focus the input field
    document.getElementById("prompt-input")?.focus();
  };

  return (
    <main className="flex flex-col h-screen max-h-screen p-4">
      <h1 className="text-2xl font-semibold mb-4">
        Iterative Image Generation 🪄
      </h1>

      <div className="flex-1 overflow-y-auto mb-4 border rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {imageHistory.map((item) => (
            <div
              key={item.id}
              className="border rounded-lg overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="p-3 border-b bg-gray-50">
                <p className="text-sm font-medium truncate" title={item.prompt}>
                  {item.prompt}
                </p>
              </div>

              {/* Display reference images if any */}
              {item.referenceImages && item.referenceImages.length > 0 && (
                <div className="p-2 border-b bg-gray-50 flex flex-wrap gap-1">
                  {item.referenceImages.map((img, idx) => (
                    <div key={idx} className="w-8 h-8 relative">
                      <img
                        src={img}
                        alt="Reference"
                        className="w-full h-full object-cover rounded"
                      />
                    </div>
                  ))}
                  <span className="text-xs text-gray-500 flex items-center ml-1">
                    {item.referenceImages.length} reference{" "}
                    {item.referenceImages.length === 1 ? "image" : "images"}
                  </span>
                </div>
              )}

              <div className="aspect-square relative bg-gray-100 flex items-center justify-center">
                {item.isLoading ? (
                  <div className="animate-pulse flex flex-col items-center">
                    <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="mt-2 text-sm text-gray-500">Generating...</p>
                  </div>
                ) : item.error ? (
                  <div className="text-center p-4 text-red-500">
                    <p>Error: {item.error}</p>
                  </div>
                ) : item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.prompt}
                    className="w-full h-full object-contain"
                  />
                ) : null}
              </div>

              <div className="p-3 flex justify-between items-center">
                <button
                  onClick={() => handleIterateOnImage(item.id)}
                  className="text-sm text-blue-600 hover:text-blue-800"
                  disabled={item.isLoading || Boolean(item.error)}
                >
                  Iterate on this
                </button>

                {item.imageUrl && (
                  <a
                    href={item.imageUrl}
                    download={`generated-image-${item.id}.png`}
                    className="text-sm text-gray-600 hover:text-gray-800"
                  >
                    Download
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>

        <div ref={messagesEndRef} />
      </div>

      {/* Reference images preview */}
      {referenceImagePreviews.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-medium mb-2">Reference Images:</h3>
          <div className="flex flex-wrap gap-2 mb-2">
            {referenceImagePreviews.map((url, index) => (
              <div key={index} className="relative">
                <img
                  src={url}
                  alt={`Reference ${index + 1}`}
                  className="w-16 h-16 object-cover rounded"
                />
                <button
                  type="button"
                  onClick={() => removeReferenceImage(index)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
                >
                  &times;
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          // If specifically iterating on an image, use that image
          // Otherwise, if there's at least one image in history, use the last one
          let imageIdToUse = undefined;

          if (currentIterationImageId) {
            imageIdToUse = currentIterationImageId;
          } else if (imageHistory.length > 0) {
            // Automatically use the last image if available
            imageIdToUse = imageHistory[imageHistory.length - 1].id;
          }

          handleSubmit(e, imageIdToUse);
        }}
        className="flex flex-col gap-2"
      >
        <div className="flex-1">
          <div className="relative">
            {currentIterationImageId && (
              <div className="absolute -top-8 left-0 bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full flex items-center">
                <span>Iterating on image</span>
                <button
                  onClick={() => setCurrentIterationImageId(null)}
                  className="ml-1 text-blue-700 hover:text-blue-900"
                >
                  ×
                </button>
              </div>
            )}
            <textarea
              id="prompt-input"
              className="w-full border rounded-lg p-3 resize-none"
              rows={2}
              placeholder={
                currentIterationImageId || imageHistory.length > 0
                  ? "Enter a prompt to modify the image..."
                  : "Describe the image you want to generate..."
              }
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          </div>
        </div>

        <div className="flex justify-between items-center">
          {!currentIterationImageId && imageHistory.length === 0 && (
            <label
              htmlFor="reference-image-upload"
              className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg cursor-pointer hover:bg-gray-300 flex items-center"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              Add Reference Images
              <input
                id="reference-image-upload"
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleReferenceImageChange}
              />
            </label>
          )}

          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg disabled:opacity-50 flex items-center"
          >
            {loading ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Processing...
              </>
            ) : imageHistory.length > 0 ? (
              "Modify Image"
            ) : (
              "Generate Image"
            )}
          </button>
        </div>
      </form>
    </main>
  );
}
