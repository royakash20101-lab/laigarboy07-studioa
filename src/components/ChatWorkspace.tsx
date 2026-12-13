import {
  Bot,
  Copy,
  Loader2,
  Mic,
  Plus,
  Send,
  Square,
  User,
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
import { RichText } from "./RichText";

interface ChatWorkspaceProps {
  history: ChatMessage[];
  setHistory: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  language: StudioLanguage;
  voice: VoicePersona;
  copy: StudioStrings;
  initialPrompt: string;
  onConsumeInitialPrompt: () => void;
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

export function ChatWorkspace({
  history,
  setHistory,
  language,
  voice,
  copy,
  initialPrompt,
  onConsumeInitialPrompt,
  onNotify,
}: ChatWorkspaceProps) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history, loading]);

  useEffect(() => {
    if (initialPrompt.trim()) {
      const promptToSend = initialPrompt.trim();
      onConsumeInitialPrompt();
      void handleSend(promptToSend);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      recognitionRef.current?.stop();
    };
  }, []);

  async function handleSend(overrideText?: string) {
    const text = (overrideText ?? message).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text,
      timestamp: Date.now(),
    };

    const nextHistory = [...history, userMsg];
    setHistory(nextHistory);
    if (!overrideText) setMessage("");
    setLoading(true);

    try {
      const reply = await sendChatPrompt({
        message: text,
        history: history.map((m) => ({ role: m.role, text: m.text })),
        language,
        mode: "chat",
      });

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        text: reply,
        timestamp: Date.now(),
      };
      setHistory((prev) => [...prev, assistantMsg]);
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Unable to get a response right now."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      onNotify("success", copy.chat.copied);
    } catch {
      onNotify(
        "error",
        language === "Hindi" ? "कॉपी नहीं हो पाया।" : "Could not copy to clipboard."
      );
    }
  }

  async function handleSpeak(msg: ChatMessage) {
    if (speakingId === msg.id) {
      audioRef.current?.pause();
      audioRef.current = null;
      setSpeakingId(null);
      return;
    }

    audioRef.current?.pause();
    audioRef.current = null;
    setSpeakingId(null);
    setLoadingAudioId(msg.id);

    try {
      const { audioBase64, mimeType } = await synthesizeSpeech({
        text: msg.text,
        voice,
        language,
      });
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audioRef.current = audio;
      setSpeakingId(msg.id);
      audio.onended = () => setSpeakingId(null);
      audio.onerror = () => setSpeakingId(null);
      await audio.play();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Could not play audio response."
      );
    } finally {
      setLoadingAudioId(null);
    }
  }

  async function toggleVoiceInput() {
    if (listening) {
      recognitionRef.current?.stop();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      setListening(false);
      return;
    }

    const SpeechCtor = getSpeechRecognitionCtor();
    if (SpeechCtor) {
      const recognition = new SpeechCtor();
      recognition.lang = language === "Hindi" ? "hi-IN" : "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setMessage((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = () => {
        setListening(false);
      };
      recognition.onend = () => {
        setListening(false);
      };
      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
      return;
    }

    // MediaRecorder + Gemini Transcribe fallback
    if (!navigator.mediaDevices?.getUserMedia) {
      onNotify(
        "error",
        language === "Hindi"
          ? "इस ब्राउज़र में माइक्रोफ़ोन उपलब्ध नहीं है।"
          : "Microphone access is not available in this browser."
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
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        try {
          const base64 = await blobToBase64(blob);
          const text = await transcribeAudio({
            audioBase64: base64,
            mimeType: blob.type || "audio/webm",
            language,
          });
          if (text) {
            setMessage((prev) => (prev ? `${prev} ${text}` : text));
          }
        } catch (err) {
          onNotify(
            "error",
            err instanceof Error ? err.message : "Audio transcription failed."
          );
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setListening(true);
    } catch {
      onNotify(
        "error",
        language === "Hindi"
          ? "माइक्रोफ़ोन की अनुमति नहीं मिली।"
          : "Microphone permission was denied."
      );
    }
  }

  return (
    <div className="max-w-4xl mx-auto h-full flex flex-col">
      <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-200 dark:border-slate-800/90">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {copy.chat.title}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {language === "Hindi" ? "हिन्दी और इंग्लिश" : "Hindi & English"} ·{" "}
            {history.length}{" "}
            {language === "Hindi" ? "संदेश" : history.length === 1 ? "message" : "messages"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            audioRef.current?.pause();
            setSpeakingId(null);
            setHistory([]);
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] text-slate-700 dark:text-slate-200 hover:border-violet-500/60 hover:text-violet-600 dark:hover:text-violet-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus size={16} />
          <span>{copy.chat.newChat}</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pr-1 pb-4">
        {history.length === 0 ? (
          <div className="py-10 text-center max-w-2xl mx-auto">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-violet-600/10 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 mb-4">
              <Bot size={26} />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              {copy.chat.emptyTitle}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
              {copy.chat.emptyBody}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              {copy.chat.starters.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => void handleSend(starter)}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] hover:border-violet-500/60 transition-colors text-sm text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        ) : (
          history.map((item) => {
            const isUser = item.role === "user";
            const timeLabel = new Date(item.timestamp).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            });
            return (
              <article
                key={item.id}
                className={`p-5 rounded-2xl border ${
                  isUser
                    ? "bg-violet-600/8 dark:bg-violet-500/10 border-violet-200 dark:border-violet-500/25 ml-4 sm:ml-12"
                    : "bg-white dark:bg-[#111624] border-slate-200 dark:border-slate-800 mr-0 sm:mr-8"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {isUser ? (
                      <User size={15} className="text-violet-600 dark:text-violet-400" />
                    ) : (
                      <Bot size={15} className="text-violet-600 dark:text-violet-400" />
                    )}
                    <span>{isUser ? copy.chat.you : copy.chat.assistant}</span>
                    <span className="text-slate-400 dark:text-slate-500 font-normal">·</span>
                    <span className="font-mono font-normal text-slate-400 dark:text-slate-500 tabular-nums">
                      {timeLabel}
                    </span>
                  </div>
                </div>

                {isUser ? (
                  <p className="text-[15px] leading-relaxed text-slate-800 dark:text-slate-100 whitespace-pre-wrap">
                    {item.text}
                  </p>
                ) : (
                  <RichText
                    content={item.text}
                    onCopy={(copied) => {
                      if (copied) onNotify("success", copy.chat.copied);
                    }}
                  />
                )}

                {!isUser && (
                  <div className="flex items-center gap-4 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => void handleCopy(item.text)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors cursor-pointer"
                    >
                      <Copy size={14} />
                      <span>{copy.chat.copy}</span>
                    </button>
                    <button
                      type="button"
                      disabled={loadingAudioId === item.id}
                      onClick={() => void handleSpeak(item)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {loadingAudioId === item.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : speakingId === item.id ? (
                        <Square size={13} />
                      ) : (
                        <Volume2 size={14} />
                      )}
                      <span>
                        {speakingId === item.id ? copy.chat.stopAudio : copy.chat.listen}
                      </span>
                    </button>
                  </div>
                )}
              </article>
            );
          })
        )}

        {loading && (
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] mr-0 sm:mr-8">
            <div className="flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 size={16} className="animate-spin text-violet-600 dark:text-violet-400" />
              <span>
                {language === "Hindi"
                  ? "LAIGARBOY07 AI जवाब लिख रहा है..."
                  : "LAIGARBOY07 AI is responding..."}
              </span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="mt-2 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] flex items-center gap-2 focus-within:border-violet-500 transition-colors"
      >
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={copy.chat.placeholder}
          className="flex-1 min-w-0 bg-transparent outline-none px-3 py-2 text-sm sm:text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
        />
        <button
          type="button"
          onClick={() => void toggleVoiceInput()}
          aria-label="Voice input"
          className={`p-2.5 rounded-xl transition-colors cursor-pointer shrink-0 ${
            listening
              ? "bg-rose-600 text-white"
              : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-violet-600 dark:hover:text-violet-400"
          }`}
        >
          {listening ? <Square size={18} /> : <Mic size={18} />}
        </button>
        <button
          type="submit"
          disabled={loading || !message.trim()}
          aria-label="Send message"
          className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-45 text-white font-medium text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
        </button>
      </form>
    </div>
  );
}
