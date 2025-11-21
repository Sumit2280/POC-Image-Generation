export type AspectRatio = "1:1" | "4:3" | "3:4" | "16:9" | "9:16";

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: number;
}
