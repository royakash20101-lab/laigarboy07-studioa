export type StudioPage =
  | "Home"
  | "AI Chat"
  | "Image Generator"
  | "Video Generator"
  | "Code Generator"
  | "Voice Assistant"
  | "Settings";

export type StudioLanguage = "Hindi" | "English";

export type VoicePersona = "Kore" | "Puck" | "Charon" | "Fenrir" | "Zephyr";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: number;
}

export interface GeneratedArtwork {
  id: string;
  prompt: string;
  title: string;
  designNotes: string;
  refinedPrompt: string;
  palette: string[];
  aspectRatio: string;
  style: string;
  width: number;
  height: number;
  svg: string;
  createdAt: number;
}

export interface StoryboardScene {
  sceneNumber: number;
  title: string;
  durationSec: number;
  cameraMotion: "zoom-in" | "zoom-out" | "pan-left" | "pan-right";
  narration: string;
  visualNotes: string;
  svg: string;
}

export interface GeneratedStoryboard {
  id: string;
  prompt: string;
  title: string;
  summary: string;
  mood: string;
  aspectRatio: "16:9" | "9:16";
  width: number;
  height: number;
  scenes: StoryboardScene[];
  createdAt: number;
}

export interface GeneratedCodeItem {
  id: string;
  prompt: string;
  title: string;
  filename: string;
  language: string;
  code: string;
  explanation: string;
  previewHtml: string;
  createdAt: number;
}

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  text: string;
}
