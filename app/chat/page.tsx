"use client";
import { useState, useRef, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";

interface Message {
  role: "user" | "model";
  content: string;
  images?: string[];
}

export default function ChatPage() {
  const [sessionId, setSessionId] = useState<string>("");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviewUrls, setImagePreviewUrls] = useState<string[]>([]);
  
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
  }, [messages]);
  
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setSelectedImages([...selectedImages, ...newFiles]);
      
      // Create object URLs for preview
      const newImageUrls = newFiles.map(file => URL.createObjectURL(file));
      setImagePreviewUrls([...imagePreviewUrls, ...newImageUrls]);
    }
  };
  
  const removeImage = (index: number) => {
    setSelectedImages(selectedImages.filter((_, i) => i !== index));
    
    // Revoke the URL to prevent memory leaks
    URL.revokeObjectURL(imagePreviewUrls[index]);
    setImagePreviewUrls(imagePreviewUrls.filter((_, i) => i !== index));
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!message.trim() && selectedImages.length === 0) return;
    
    // Add user message to UI immediately
    const userMessage: Message = {
      role: "user",
      content: message,
      images: imagePreviewUrls
    };
    
    setMessages([...messages, userMessage]);
    setLoading(true);
    
    try {
      // Convert images to base64 if any
      const base64Images = await Promise.all(
        selectedImages.map(file => {
          return new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = error => reject(error);
          });
        })
      );
      
      // Send request to the API
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          sessionId,
          images: base64Images
        }),
      });
      
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      // Add model response to chat
      setMessages(prev => [
        ...prev, 
        { 
          role: "model", 
          content: data.text
        }
      ]);
    } catch (error) {
      console.error("Error in chat:", error);
      // Show error in chat
      setMessages(prev => [
        ...prev, 
        { 
          role: "model", 
          content: "Sorry, there was an error processing your request. Please try again." 
        }
      ]);
    } finally {
      setLoading(false);
      setMessage("");
      setSelectedImages([]);
      setImagePreviewUrls([]);
    }
  };

  return (
    <main className="flex flex-col h-screen max-h-screen p-4">
      <h1 className="text-2xl font-semibold mb-4">Chat with Gemini 🪄</h1>
      
      <div className="flex-1 overflow-y-auto mb-4 border rounded-lg p-4">
        {messages.map((msg, index) => (
          <div 
            key={index} 
            className={`mb-4 ${
              msg.role === "user" ? "text-right" : "text-left"
            }`}
          >
            <div 
              className={`inline-block p-3 rounded-lg ${
                msg.role === "user" 
                  ? "bg-blue-500 text-white" 
                  : "bg-gray-200 text-black"
              }`}
            >
              {msg.content}
            </div>
            
            {/* Display images for user messages */}
            {msg.role === "user" && msg.images && msg.images.length > 0 && (
              <div className="flex flex-wrap justify-end mt-2 gap-2">
                {msg.images.map((img, imgIndex) => (
                  <img
                    key={imgIndex}
                    src={img}
                    alt={`Attached image ${imgIndex + 1}`}
                    className="w-24 h-24 object-cover rounded"
                  />
                ))}
              </div>
            )}
          </div>
        ))}
        
        {loading && (
          <div className="text-left mb-4">
            <div className="inline-block p-3 bg-gray-200 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }}></div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      {/* Image previews */}
      {imagePreviewUrls.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {imagePreviewUrls.map((url, index) => (
            <div key={index} className="relative">
              <img 
                src={url} 
                alt={`Preview ${index + 1}`} 
                className="w-16 h-16 object-cover rounded" 
              />
              <button
                type="button"
                onClick={() => removeImage(index)}
                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs"
              >
                &times;
              </button>
            </div>
          ))}
        </div>
      )}
      

      <form onSubmit={handleSubmit} className="flex items-end gap-2">
        <div className="flex-1">
          <textarea
            className="w-full border rounded-lg p-3 resize-none"
            rows={2}
            placeholder="Type your message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>
        
        <label 
          htmlFor="image-upload"
          className="p-3 bg-gray-200 rounded-lg cursor-pointer hover:bg-gray-300"
        >
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor" 
            className="w-6 h-6"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <input
            id="image-upload"
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleImageChange}
          />
        </label>
        
        <button
          type="submit"
          disabled={loading || (!message.trim() && selectedImages.length === 0)}
          className="p-3 bg-blue-500 text-white rounded-lg disabled:opacity-50"
        >
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor" 
            className="w-6 h-6"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </form>
    </main>
  );
}
