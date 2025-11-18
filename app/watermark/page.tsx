"use client";

import React, { useState } from "react";

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("© MySite");
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleUpload = async () => {
    if (!file) return alert("Please select an image first");
    setLoading(true);
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("text", text);

    const res = await fetch("/api/watermark", {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      alert("Failed to process image");
      setLoading(false);
      return;
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    setResult(url);
    setLoading(false);
  };

  return (
    <div style={{ padding: "2rem", maxWidth: 600, margin: "0 auto" }}>
      <h2>🖼️ Add Watermark to Image</h2>

      <input
        type="file"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          setFile(file || null);
          if (file) setPreview(URL.createObjectURL(file));
        }}
      />
      <br />

      <input
        type="text"
        placeholder="Enter watermark text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        style={{ marginTop: 10, width: "100%", padding: "8px" }}
      />
      <br />

      <button
        onClick={handleUpload}
        disabled={loading}
        style={{
          marginTop: 10,
          padding: "10px 20px",
          background: "#0070f3",
          color: "white",
          border: "none",
          borderRadius: 4,
        }}
      >
        {loading ? "Processing..." : "Add Watermark"}
      </button>

      <div style={{ marginTop: 20 }}>
        {preview && (
          <>
            <h4>Original Image:</h4>
            <img
              src={preview}
              alt="Preview"
              style={{ maxWidth: "100%", border: "1px solid #ccc" }}
            />
          </>
        )}

        {result && (
          <>
            <h4>Watermarked Image:</h4>
            <img
              src={result}
              alt="Watermarked"
              style={{ maxWidth: "100%", border: "1px solid #ccc" }}
            />
            <br />
            <a
              href={result}
              download="watermarked.png"
              style={{
                display: "inline-block",
                marginTop: 10,
                background: "#28a745",
                color: "white",
                padding: "8px 12px",
                borderRadius: 4,
                textDecoration: "none",
              }}
            >
              Download Image
            </a>
          </>
        )}
      </div>
    </div>
  );
}
