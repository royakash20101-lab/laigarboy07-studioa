import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Code,
  Globe,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Settings,
  Sun,
  Trash2,
  Video,
  X,
  AlertCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ChatWorkspace } from "./components/ChatWorkspace";
import { CodeWorkspace } from "./components/CodeWorkspace";
import { ImageWorkspace } from "./components/ImageWorkspace";
import { VideoWorkspace } from "./components/VideoWorkspace";
import { VoiceWorkspace } from "./components/VoiceWorkspace";
import { getStudioCopy } from "./i18n";
import { svgToDataUri } from "./lib/studioApi";
import type {
  ChatMessage,
  GeneratedArtwork,
  GeneratedCodeItem,
  GeneratedStoryboard,
  StudioLanguage,
  StudioPage,
  ToastMessage,
  VoicePersona,
} from "./types";

const STORAGE_KEYS = {
  theme: "lb07_theme",
  language: "lb07_language",
  voice: "lb07_voice",
  autoSpeak: "lb07_autospeak",
  chat: "lb07_chat_history",
  artworks: "lb07_artworks",
  storyboards: "lb07_storyboards",
  code: "lb07_code_items",
};

const VOICE_PERSONAS: VoicePersona[] = ["Kore", "Puck", "Charon", "Fenrir", "Zephyr"];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export default function App() {
  const [page, setPage] = useState<StudioPage>("Home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dark, setDark] = useState<boolean>(() => readStorage(STORAGE_KEYS.theme, true));
  const [language, setLanguage] = useState<StudioLanguage>(() =>
    readStorage<StudioLanguage>(STORAGE_KEYS.language, "Hindi")
  );
  const [voice, setVoice] = useState<VoicePersona>(() =>
    readStorage<VoicePersona>(STORAGE_KEYS.voice, "Kore")
  );
  const [autoSpeak, setAutoSpeak] = useState<boolean>(() =>
    readStorage(STORAGE_KEYS.autoSpeak, true)
  );

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() =>
    readStorage<ChatMessage[]>(STORAGE_KEYS.chat, [])
  );
  const [artworks, setArtworks] = useState<GeneratedArtwork[]>(() =>
    readStorage<GeneratedArtwork[]>(STORAGE_KEYS.artworks, [])
  );
  const [storyboards, setStoryboards] = useState<GeneratedStoryboard[]>(() =>
    readStorage<GeneratedStoryboard[]>(STORAGE_KEYS.storyboards, [])
  );
  const [codeItems, setCodeItems] = useState<GeneratedCodeItem[]>(() =>
    readStorage<GeneratedCodeItem[]>(STORAGE_KEYS.code, [])
  );

  const [quickPrompt, setQuickPrompt] = useState("");
  const [pendingChatPrompt, setPendingChatPrompt] = useState("");
  const [pendingImagePrompt, setPendingImagePrompt] = useState("");
  const [pendingCodePrompt, setPendingCodePrompt] = useState("");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const copy = getStudioCopy(language);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    writeStorage(STORAGE_KEYS.theme, dark);
  }, [dark]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.language, language);
  }, [language]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.voice, voice);
  }, [voice]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.autoSpeak, autoSpeak);
  }, [autoSpeak]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.chat, chatHistory.slice(-40));
  }, [chatHistory]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.artworks, artworks.slice(0, 8));
  }, [artworks]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.storyboards, storyboards.slice(0, 5));
  }, [storyboards]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.code, codeItems.slice(0, 12));
  }, [codeItems]);

  const notify = useCallback((type: ToastMessage["type"], text: string) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev.slice(-2), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const toolItems: {
    id: StudioPage;
    label: string;
    description: string;
    icon: typeof MessageSquare;
  }[] = [
    {
      id: "AI Chat",
      label: copy.nav["AI Chat"],
      description: copy.toolDescriptions.chat,
      icon: MessageSquare,
    },
    {
      id: "Image Generator",
      label: copy.nav["Image Generator"],
      description: copy.toolDescriptions.image,
      icon: ImageIcon,
    },
    {
      id: "Video Generator",
      label: copy.nav["Video Generator"],
      description: copy.toolDescriptions.video,
      icon: Video,
    },
    {
      id: "Code Generator",
      label: copy.nav["Code Generator"],
      description: copy.toolDescriptions.code,
      icon: Code,
    },
    {
      id: "Voice Assistant",
      label: copy.nav["Voice Assistant"],
      description: copy.toolDescriptions.voice,
      icon: Mic,
    },
  ];

  function navigateTo(nextPage: StudioPage) {
    setPage(nextPage);
    setMobileMenuOpen(false);
  }

  function launchQuickPrompt(target: "AI Chat" | "Image Generator" | "Code Generator") {
    const text = quickPrompt.trim();
    if (!text) {
      navigateTo(target);
      return;
    }
    setQuickPrompt("");
    if (target === "AI Chat") setPendingChatPrompt(text);
    if (target === "Image Generator") setPendingImagePrompt(text);
    if (target === "Code Generator") setPendingCodePrompt(text);
    navigateTo(target);
  }

  function handleClearAllStorage() {
    setChatHistory([]);
    setArtworks([]);
    setStoryboards([]);
    setCodeItems([]);
    window.localStorage.removeItem(STORAGE_KEYS.chat);
    window.localStorage.removeItem(STORAGE_KEYS.artworks);
    window.localStorage.removeItem(STORAGE_KEYS.storyboards);
    window.localStorage.removeItem(STORAGE_KEYS.code);
    setConfirmClearOpen(false);
    notify("success", copy.settings.clearedToast);
  }

  const sidebarContent = (
    <div className="h-full flex flex-col p-5">
      <div className="mb-8 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigateTo("Home")}
          className="text-left cursor-pointer"
        >
          <div className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white font-display">
            LAIGARBOY07
          </div>
          <div className="text-xs text-violet-600 dark:text-violet-400 font-medium mt-0.5">
            Studio AI
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
          className="md:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="space-y-1 flex-1" aria-label="Studio workspace navigation">
        <button
          type="button"
          onClick={() => navigateTo("Home")}
          className={`w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
            page === "Home"
              ? "bg-violet-600 text-white"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <LayoutGrid size={18} />
          <span>{copy.nav.Home}</span>
        </button>

        <div className="pt-3 pb-1 px-3.5 text-xs font-medium text-slate-400 dark:text-slate-500">
          {language === "Hindi" ? "स्टूडियो टूल्स" : "Studio Tools"}
        </div>

        {toolItems.map((item) => {
          const Icon = item.icon;
          const active = page === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? "bg-violet-600 text-white"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
        <button
          type="button"
          onClick={() => setDark((d) => !d)}
          className="w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
          <span>{dark ? copy.lightMode : copy.darkMode}</span>
        </button>
        <button
          type="button"
          onClick={() => navigateTo("Settings")}
          className={`w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
            page === "Settings"
              ? "bg-violet-600 text-white"
              : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          <Settings size={18} />
          <span>{copy.nav.Settings}</span>
        </button>
      </div>
    </div>
  );

  const hasRecent =
    artworks.length > 0 || storyboards.length > 0 || codeItems.length > 0;

  return (
    <div className="min-h-screen flex bg-[#F8F9FC] dark:bg-[#090B12] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111624] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-white dark:bg-[#111624] border-r border-slate-200 dark:border-slate-800">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <section className="flex-1 min-w-0 flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#111624]/95 backdrop-blur flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-2 -ml-1 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <button
                type="button"
                onClick={() => navigateTo("Home")}
                className="font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                LAIGARBOY07
              </button>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {copy.nav[page]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090B12] px-2.5 py-1.5">
              <Globe size={15} className="text-slate-500 dark:text-slate-400 shrink-0" />
              <select
                aria-label="Select studio language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as StudioLanguage)}
                className="bg-transparent text-xs font-medium text-slate-800 dark:text-slate-100 outline-none cursor-pointer"
              >
                <option value="Hindi" className="bg-white dark:bg-[#111624]">
                  Hindi
                </option>
                <option value="English" className="bg-white dark:bg-[#111624]">
                  English
                </option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label={copy.changeTheme}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090B12] text-slate-700 dark:text-slate-200 hover:border-violet-500/60 transition-colors cursor-pointer shrink-0"
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {page === "Home" && (
            <div className="max-w-5xl mx-auto space-y-10">
              {/* Studio Hero & Quick Launcher */}
              <div className="py-6 sm:py-10 text-center max-w-3xl mx-auto">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-violet-600 text-white mb-5">
                  <Bot size={30} />
                </div>
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">
                  {copy.homeHeading}
                </h1>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
                  {copy.homeSubtitle}
                </p>

                <div className="mt-7 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] focus-within:border-violet-500 transition-colors">
                  <input
                    value={quickPrompt}
                    onChange={(e) => setQuickPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        launchQuickPrompt("AI Chat");
                      }
                    }}
                    placeholder={copy.quickPromptPlaceholder}
                    className="w-full bg-transparent px-4 py-3 text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 px-2 pb-1 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    <span className="text-xs text-slate-400 dark:text-slate-500 px-2">
                      {copy.studioTagline}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => launchQuickPrompt("Image Generator")}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-violet-500/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copy.quickLaunchImage}
                      </button>
                      <button
                        type="button"
                        onClick={() => launchQuickPrompt("Code Generator")}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-violet-500/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copy.quickLaunchCode}
                      </button>
                      <button
                        type="button"
                        onClick={() => launchQuickPrompt("AI Chat")}
                        className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>{copy.quickLaunchChat}</span>
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tool Grid */}
              <section aria-label="AI Studio Tools">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {toolItems.map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => navigateTo(tool.id)}
                        className="group p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] hover:border-violet-500/70 transition-colors text-left flex flex-col justify-between cursor-pointer"
                      >
                        <div>
                          <div className="w-11 h-11 rounded-xl bg-violet-600/10 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center mb-4">
                            <Icon size={22} />
                          </div>
                          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
                            {tool.label}
                          </h2>
                          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                            {tool.description}
                          </p>
                        </div>
                        <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400">
                          <span>{copy.openTool}</span>
                          <ArrowRight
                            size={14}
                            className="transition-transform group-hover:translate-x-0.5"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Recent Creations */}
              <section className="pt-2 border-t border-slate-200 dark:border-slate-800/90">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {copy.recentCreations}
                  </h2>
                  <span className="text-xs font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                    {artworks.length + storyboards.length + codeItems.length}
                  </span>
                </div>

                {!hasRecent ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {copy.recentEmpty}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {artworks.slice(0, 2).map((art) => (
                      <button
                        key={art.id}
                        type="button"
                        onClick={() => navigateTo("Image Generator")}
                        className="flex items-center gap-3.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] hover:border-violet-500/60 text-left transition-colors cursor-pointer"
                      >
                        <img
                          src={svgToDataUri(art.svg)}
                          alt={art.title}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-lg object-cover bg-slate-100 dark:bg-[#090B12] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {art.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            {copy.nav["Image Generator"]} · {art.aspectRatio}
                          </div>
                        </div>
                      </button>
                    ))}

                    {storyboards.slice(0, 2).map((sb) => (
                      <button
                        key={sb.id}
                        type="button"
                        onClick={() => navigateTo("Video Generator")}
                        className="flex items-center gap-3.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] hover:border-violet-500/60 text-left transition-colors cursor-pointer"
                      >
                        <div className="w-14 h-14 rounded-lg bg-violet-600/10 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                          <Video size={20} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {sb.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            {copy.nav["Video Generator"]} · {sb.scenes.length} scenes
                          </div>
                        </div>
                      </button>
                    ))}

                    {codeItems.slice(0, 2).map((codeItem) => (
                      <button
                        key={codeItem.id}
                        type="button"
                        onClick={() => navigateTo("Code Generator")}
                        className="flex items-center gap-3.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] hover:border-violet-500/60 text-left transition-colors cursor-pointer"
                      >
                        <div className="w-14 h-14 rounded-lg bg-violet-600/10 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                          <Code size={20} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {codeItem.title}
                          </div>
                          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            {codeItem.filename}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {page === "AI Chat" && (
            <ChatWorkspace
              history={chatHistory}
              setHistory={setChatHistory}
              language={language}
              voice={voice}
              copy={copy}
              initialPrompt={pendingChatPrompt}
              onConsumeInitialPrompt={() => setPendingChatPrompt("")}
              onNotify={notify}
            />
          )}

          {page === "Image Generator" && (
            <ImageWorkspace
              artworks={artworks}
              setArtworks={setArtworks}
              language={language}
              copy={copy}
              initialPrompt={pendingImagePrompt}
              onConsumeInitialPrompt={() => setPendingImagePrompt("")}
              onNotify={notify}
            />
          )}

          {page === "Video Generator" && (
            <VideoWorkspace
              storyboards={storyboards}
              setStoryboards={setStoryboards}
              language={language}
              voice={voice}
              copy={copy}
              onNotify={notify}
            />
          )}

          {page === "Code Generator" && (
            <CodeWorkspace
              items={codeItems}
              setItems={setCodeItems}
              language={language}
              copy={copy}
              initialPrompt={pendingCodePrompt}
              onConsumeInitialPrompt={() => setPendingCodePrompt("")}
              onNotify={notify}
            />
          )}

          {page === "Voice Assistant" && (
            <VoiceWorkspace
              language={language}
              voice={voice}
              setVoice={setVoice}
              autoSpeak={autoSpeak}
              setAutoSpeak={setAutoSpeak}
              copy={copy}
              onNotify={notify}
            />
          )}

          {page === "Settings" && (
            <div className="max-w-2xl mx-auto">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {copy.settings.title}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {copy.settings.subtitle}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] divide-y divide-slate-200 dark:divide-slate-800">
                <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">
                      {copy.settings.languageLabel}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {copy.settings.languageDesc}
                    </p>
                  </div>
                  <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#090B12] border border-slate-200 dark:border-slate-800">
                    {(["Hindi", "English"] as const).map((langOption) => (
                      <button
                        key={langOption}
                        type="button"
                        onClick={() => setLanguage(langOption)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          language === langOption
                            ? "bg-violet-600 text-white"
                            : "text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {langOption}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">
                      {copy.settings.themeLabel}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {copy.settings.themeDesc}
                    </p>
                  </div>
                  <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#090B12] border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setDark(true)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        dark ? "bg-violet-600 text-white" : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {copy.darkMode}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDark(false)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        !dark ? "bg-violet-600 text-white" : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {copy.lightMode}
                    </button>
                  </div>
                </div>

                <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">
                      {copy.settings.voiceLabel}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {copy.settings.voiceDesc}
                    </p>
                  </div>
                  <select
                    value={voice}
                    onChange={(e) => setVoice(e.target.value as VoicePersona)}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090B12] px-3.5 py-2 text-xs font-medium text-slate-900 dark:text-white outline-none cursor-pointer"
                  >
                    {VOICE_PERSONAS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">
                      {copy.settings.autoSpeakLabel}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {copy.settings.autoSpeakDesc}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoSpeak}
                    onChange={(e) => setAutoSpeak(e.target.checked)}
                    className="w-4 h-4 accent-violet-600 cursor-pointer"
                  />
                </div>

                <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">
                      {copy.settings.storageLabel}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {copy.settings.storageDesc}
                    </p>
                  </div>
                  {!confirmClearOpen ? (
                    <button
                      type="button"
                      onClick={() => setConfirmClearOpen(true)}
                      className="px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trash2 size={14} />
                      <span>{copy.settings.clearAll}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmClearOpen(false)}
                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copy.settings.cancel}
                      </button>
                      <button
                        type="button"
                        onClick={handleClearAllStorage}
                        className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copy.settings.confirmClear}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>

        <footer className="px-6 py-4 border-t border-slate-200 dark:border-slate-800/90 text-center text-xs text-slate-500 dark:text-slate-400">
          {copy.footer}
        </footer>
      </section>

      {/* Non-blocking Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center gap-2.5 shadow-lg ${
                toast.type === "error"
                  ? "bg-rose-50 dark:bg-rose-950/95 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200"
                  : toast.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/95 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
                  : "bg-white dark:bg-[#111624] border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100"
              }`}
            >
              {toast.type === "error" ? (
                <AlertCircle size={16} className="shrink-0" />
              ) : toast.type === "success" ? (
                <CheckCircle2 size={16} className="shrink-0" />
              ) : (
                <Info size={16} className="shrink-0" />
              )}
              <span className="flex-1 min-w-0">{toast.text}</span>
              <button
                type="button"
                onClick={() =>
                  setToasts((prev) => prev.filter((item) => item.id !== toast.id))
                }
                aria-label="Dismiss notification"
                className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
