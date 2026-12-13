import {
  Loader2,
  Mic,
  Send,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { StudioStrings } from "../i18n";
import {
  blobToBase64,
  sendChatPrompt,
  synthesizeSpeech,
  transcribeAudio,
} from "../lib/studioApi";
import type { ChatMessage, StudioLanguage, VoicePersona } from "../types";

const VOICE_OPTIONS: VoicePersona[] = ["Kore", "Puck", "Charon", "Fenrir", "Zephyr"];

interface VoiceWorkspaceProps {
  language: StudioLanguage;
  voice: VoicePersona;
  setVoice: (v: VoicePersona) => void;
  autoSpeak: boolean;
  setAutoSpeak: (v: boolean) => void;
  copy: StudioStrings;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<SpeechRecognitionAlternativeLike>>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function VoiceWorkspace({
  language,
  voice,
  setVoice,
  autoSpeak,
  setAutoSpeak,
  copy,
  onNotify,
}: VoiceWorkspaceProps) {
  const [turns, setTurns] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<"idle" | "listening" | "recording" | "thinking" | "speaking">("idle");
  const [typedInput, setTypedInput] = useState("");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      recognitionRef.current?.stop();
    };
  }, []);

  async function speakText(text: string) {
    audioRef.current?.pause();
    audioRef.current = null;
    setStatus("speaking");
    try {
      const { audioBase64, mimeType } = await synthesizeSpeech({
        text,
        voice,
        language,
      });
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audioRef.current = audio;
      audio.onended = () => setStatus("idle");
      audio.onerror = () => setStatus("idle");
      await audio.play();
    } catch (err) {
      setStatus("idle");
      onNotify(
        "error",
        err instanceof Error ? err.message : "Could not synthesize speech."
      );
    }
  }

  async function processSpokenText(transcript: string) {
    const clean = transcript.trim();
    if (!clean) {
      setStatus("idle");
      return;
    }

    const userTurn: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text: clean,
      timestamp: Date.now(),
    };
    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    setStatus("thinking");

    try {
      const reply = await sendChatPrompt({
        message: clean,
        history: turns.map((t) => ({ role: t.role, text: t.text })),
        language,
        mode: "voice",
      });

      const assistantTurn: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        text: reply,
        timestamp: Date.now(),
      };
      setTurns((prev) => [...prev, assistantTurn]);

      if (autoSpeak) {
        await speakText(reply);
      } else {
        setStatus("idle");
      }
    } catch (err) {
      setStatus("idle");
      onNotify(
        "error",
        err instanceof Error ? err.message : "Voice response failed."
      );
    }
  }

  async function handlePrimaryMicClick() {
    if (status === "speaking") {
      audioRef.current?.pause();
      audioRef.current = null;
      setStatus("idle");
      return;
    }

    if (status === "listening") {
      recognitionRef.current?.stop();
      setStatus("idle");
      return;
    }

    if (status === "recording") {
      mediaRecorderRef.current?.stop();
      return;
    }

    if (status === "thinking") return;

    const SpeechCtor = getSpeechRecognitionCtor();
    if (SpeechCtor) {
      const recognition = new SpeechCtor();
      recognition.lang = language === "Hindi" ? "hi-IN" : "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      let captured = false;

      recognition.onresult = (event) => {
        captured = true;
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? "";
        void processSpokenText(transcript);
      };
      recognition.onerror = () => {
        if (!captured) setStatus("idle");
      };
      recognition.onend = () => {
        if (!captured) setStatus("idle");
      };

      recognitionRef.current = recognition;
      setStatus("listening");
      recognition.start();
      return;
    }

    // Fallback to MediaRecorder + Gemini Transcribe
    if (!navigator.mediaDevices?.getUserMedia) {
      onNotify(
        "error",
        language === "Hindi"
          ? "माइक्रोफ़ोन उपलब्ध नहीं है। नीचे टेक्स्ट बॉक्स से पूछ सकते हैं।"
          : "Microphone is unavailable. You can use the prompt box below."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setStatus("thinking");
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        try {
          const base64 = await blobToBase64(blob);
          const transcript = await transcribeAudio({
            audioBase64: base64,
            mimeType: blob.type || "audio/webm",
            language,
          });
          await processSpokenText(transcript);
        } catch (err) {
          setStatus("idle");
          onNotify(
            "error",
            err instanceof Error ? err.message : "Could not transcribe audio."
          );
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setStatus("recording");
    } catch {
      onNotify(
        "error",
        language === "Hindi"
          ? "माइक्रोफ़ोन की अनुमति नहीं मिली।"
          : "Microphone permission denied."
      );
    }
  }

  const statusText =
    status === "listening" || status === "recording"
      ? language === "Hindi"
        ? "सुन रहा हूँ..."
        : "Listening..."
      : status === "thinking"
      ? copy.voice.thinking
      : status === "speaking"
      ? copy.voice.speaking
      : copy.voice.ready;

  const isActiveWave = status === "listening" || status === "recording" || status === "speaking";

  return (
    <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5">
        <div className="p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] text-center">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
            {copy.voice.title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-7">
            {copy.voice.subtitle}
          </p>

          <button
            type="button"
            disabled={status === "thinking"}
            onClick={() => void handlePrimaryMicClick()}
            className={`mx-auto w-28 h-28 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
              status === "listening" || status === "recording"
                ? "bg-rose-600 hover:bg-rose-500 text-white"
                : status === "speaking"
                ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                : "bg-violet-600 hover:bg-violet-500 text-white"
            }`}
            aria-label={copy.voice.startListening}
          >
            {status === "thinking" ? (
              <Loader2 size={38} className="animate-spin" />
            ) : status === "listening" || status === "recording" || status === "speaking" ? (
              <Square size={32} />
            ) : (
              <Mic size={40} />
            )}
          </button>

          <div className="h-10 mt-6 flex items-end justify-center gap-1.5" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
              <span
                key={idx}
                className={`w-1.5 rounded-full transition-colors ${
                  isActiveWave
                    ? "bg-violet-600 dark:bg-violet-400 h-8 voice-bar"
                    : "bg-slate-200 dark:bg-slate-700 h-2.5"
                }`}
                style={
                  isActiveWave
                    ? { animationDelay: `${idx * 110}ms` }
                    : undefined
                }
              />
            ))}
          </div>

          <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
            {statusText}
          </p>

          <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4 text-left">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                {copy.voice.voiceLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {VOICE_OPTIONS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVoice(v)}
                    className={`px-2.5 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      voice === v
                        ? "bg-violet-600 border-violet-600 text-white"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090B12] text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm text-slate-700 dark:text-slate-200">
                {copy.voice.autoSpeak}
              </span>
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={(e) => setAutoSpeak(e.target.checked)}
                className="w-4 h-4 accent-violet-600"
              />
            </label>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] overflow-hidden min-h-[420px]">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            {language === "Hindi" ? "लाइव संवाद" : "Conversation Transcript"}
          </div>
          {turns.length > 0 && (
            <button
              type="button"
              onClick={() => {
                audioRef.current?.pause();
                setStatus("idle");
                setTurns([]);
              }}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
            >
              <Trash2 size={14} />
              <span>{copy.voice.clearHistory}</span>
            </button>
          )}
        </div>

        <div className="flex-1 p-5 overflow-y-auto space-y-3">
          {turns.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center py-12">
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
                {copy.voice.transcriptEmpty}
              </p>
            </div>
          ) : (
            turns.map((turn) => (
              <div
                key={turn.id}
                className={`p-4 rounded-xl border ${
                  turn.role === "user"
                    ? "bg-violet-600/8 dark:bg-violet-500/10 border-violet-200 dark:border-violet-500/25 ml-6"
                    : "bg-slate-50 dark:bg-[#090B12] border-slate-200 dark:border-slate-800 mr-6"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {turn.role === "user" ? copy.chat.you : copy.chat.assistant}
                  </span>
                  {turn.role === "assistant" && (
                    <button
                      type="button"
                      onClick={() => void speakText(turn.text)}
                      className="inline-flex items-center gap-1 text-xs text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
                    >
                      <Volume2 size={13} />
                      <span>{copy.chat.listen}</span>
                    </button>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                  {turn.text}
                </p>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!typedInput.trim() || status === "thinking") return;
            const next = typedInput.trim();
            setTypedInput("");
            void processSpokenText(next);
          }}
          className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
        >
          <input
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder={copy.voice.orTypePrompt}
            className="flex-1 min-w-0 bg-slate-50 dark:bg-[#090B12] border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-violet-500"
          />
          <button
            type="submit"
            disabled={!typedInput.trim() || status === "thinking"}
            className="p-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-45 text-white cursor-pointer shrink-0"
            aria-label="Send voice prompt"
          >
            <Send size={17} />
          </button>
        </form>
      </div>
    </div>
  );
}
