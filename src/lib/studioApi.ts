import type {
  ChatMessage,
  StudioLanguage,
  VoicePersona,
} from "../types";

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : `Request failed with status ${res.status}`
    );
  }
  return data as T;
}

export async function sendChatPrompt(params: {
  message: string;
  history: Pick<ChatMessage, "role" | "text">[];
  language: StudioLanguage;
  mode?: "chat" | "voice";
}): Promise<string> {
  const data = await postJson<{ reply: string }>("/api/chat", params);
  return data.reply;
}

export async function generateStudioCode(params: {
  prompt: string;
  targetLanguage: string;
  uiLanguage: StudioLanguage;
}): Promise<{
  title: string;
  filename: string;
  language: string;
  code: string;
  explanation: string;
  previewHtml: string;
}> {
  return postJson("/api/code", params);
}

export async function generateStudioImage(params: {
  prompt: string;
  style: string;
  aspectRatio: string;
  uiLanguage: StudioLanguage;
}): Promise<{
  title: string;
  designNotes: string;
  refinedPrompt: string;
  palette: string[];
  aspectRatio: string;
  style: string;
  width: number;
  height: number;
  svg: string;
}> {
  return postJson("/api/image", params);
}

export async function generateStudioVideo(params: {
  prompt: string;
  aspectRatio: "16:9" | "9:16";
  mood: string;
  uiLanguage: StudioLanguage;
}): Promise<{
  title: string;
  summary: string;
  mood: string;
  aspectRatio: "16:9" | "9:16";
  width: number;
  height: number;
  scenes: {
    sceneNumber: number;
    title: string;
    durationSec: number;
    cameraMotion: "zoom-in" | "zoom-out" | "pan-left" | "pan-right";
    narration: string;
    visualNotes: string;
    svg: string;
  }[];
}> {
  return postJson("/api/video", params);
}

export async function synthesizeSpeech(params: {
  text: string;
  voice: VoicePersona;
  language: StudioLanguage;
}): Promise<{ audioBase64: string; mimeType: string }> {
  return postJson("/api/tts", params);
}

export async function transcribeAudio(params: {
  audioBase64: string;
  mimeType: string;
  language: StudioLanguage;
}): Promise<string> {
  const data = await postJson<{ text: string }>("/api/transcribe", params);
  return data.text;
}

export function svgToDataUri(svg: string): string {
  const bytes = new TextEncoder().encode(svg);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

export function downloadTextFile(filename: string, content: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportSvgAsPng(
  svg: string,
  width: number,
  height: number,
  filename: string
): Promise<void> {
  const dataUri = svgToDataUri(svg);
  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = 2;
        const canvas = document.createElement("canvas");
        canvas.width = width * scale;
        canvas.height = height * scale;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas context unavailable"));
          return;
        }
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error("Could not create PNG file"));
            return;
          }
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          resolve();
        }, "image/png");
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error("Failed to render SVG for PNG export"));
    img.src = dataUri;
  });
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Failed to read audio recording"));
    reader.readAsDataURL(blob);
  });
}
