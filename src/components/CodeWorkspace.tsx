import {
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  Loader2,
  Terminal,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { StudioStrings } from "../i18n";
import { downloadTextFile, generateStudioCode } from "../lib/studioApi";
import type { GeneratedCodeItem, StudioLanguage } from "../types";

const TARGET_LANGUAGES = [
  "TypeScript",
  "React TSX",
  "HTML/CSS",
  "JavaScript",
  "Python",
  "Node.js",
  "SQL",
  "C++",
];

interface CodeWorkspaceProps {
  items: GeneratedCodeItem[];
  setItems: React.Dispatch<React.SetStateAction<GeneratedCodeItem[]>>;
  language: StudioLanguage;
  copy: StudioStrings;
  initialPrompt: string;
  onConsumeInitialPrompt: () => void;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

export function CodeWorkspace({
  items,
  setItems,
  language,
  copy,
  initialPrompt,
  onConsumeInitialPrompt,
  onNotify,
}: CodeWorkspaceProps) {
  const [prompt, setPrompt] = useState("");
  const [targetLanguage, setTargetLanguage] = useState("React TSX");
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);
  const [activeTab, setActiveTab] = useState<"code" | "preview">("code");
  const [copied, setCopied] = useState(false);

  const activeItem = items.find((i) => i.id === selectedId) ?? items[0] ?? null;

  useEffect(() => {
    if (initialPrompt.trim()) {
      const next = initialPrompt.trim();
      setPrompt(next);
      onConsumeInitialPrompt();
      void handleGenerate(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  async function handleGenerate(overridePrompt?: string) {
    const clean = (overridePrompt ?? prompt).trim();
    if (!clean || loading) return;
    setLoading(true);
    try {
      const result = await generateStudioCode({
        prompt: clean,
        targetLanguage,
        uiLanguage: language,
      });

      const created: GeneratedCodeItem = {
        id: crypto.randomUUID(),
        prompt: clean,
        title: result.title || "Generated Code",
        filename: result.filename || "snippet.txt",
        language: result.language || targetLanguage,
        code: result.code || "",
        explanation: result.explanation || "",
        previewHtml: result.previewHtml || "",
        createdAt: Date.now(),
      };

      setItems((prev) => [created, ...prev].slice(0, 15));
      setSelectedId(created.id);
      setActiveTab("code");
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Code generation failed."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCopyCode() {
    if (!activeItem) return;
    try {
      await navigator.clipboard.writeText(activeItem.code);
      setCopied(true);
      onNotify("success", copy.chat.copied);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify("error", "Unable to copy code.");
    }
  }

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 space-y-5">
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624]">
          <div className="flex items-center gap-3 mb-2">
            <Code2 className="text-violet-600 dark:text-violet-400" size={22} />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {copy.code.title}
            </h2>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            {copy.code.subtitle}
          </p>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
            {copy.code.languageLabel}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2 mb-5">
            {TARGET_LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setTargetLanguage(lang)}
                className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  targetLanguage === lang
                    ? "bg-violet-600 border-violet-600 text-white"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090B12] text-slate-700 dark:text-slate-300 hover:border-violet-500/50"
                }`}
              >
                {lang}
              </button>
            ))}
          </div>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={copy.code.placeholder}
            rows={5}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090B12] p-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-violet-500 resize-y"
          />

          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={() => void handleGenerate()}
            className="mt-4 w-full py-3 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-45 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {loading ? <Loader2 size={17} className="animate-spin" /> : <Terminal size={17} />}
            <span>{loading ? copy.code.generating : copy.code.generate}</span>
          </button>
        </div>

        {items.length > 0 && (
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624]">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
              {copy.code.historyTitle}
            </h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setActiveTab("code");
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                    activeItem?.id === item.id
                      ? "border-violet-500 bg-violet-600/8 dark:bg-violet-500/12"
                      : "border-slate-200/80 dark:border-slate-800/80 hover:border-violet-500/40"
                  }`}
                >
                  <div className="font-medium text-sm text-slate-900 dark:text-white truncate">
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5 truncate">
                    {item.filename} · {item.language}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="lg:col-span-7">
        {activeItem ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-bold text-base text-slate-900 dark:text-white truncate">
                  {activeItem.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                  {activeItem.filename} · {activeItem.language}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeItem.previewHtml && (
                  <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#090B12] border border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setActiveTab("code")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeTab === "code"
                          ? "bg-white dark:bg-[#111624] text-slate-900 dark:text-white"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {copy.code.codeTab}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("preview")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeTab === "preview"
                          ? "bg-white dark:bg-[#111624] text-slate-900 dark:text-white"
                          : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      <Eye size={13} />
                      <span>{copy.code.previewTab}</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-violet-500/60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copy.code.copyCode}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile(activeItem.filename, activeItem.code)}
                  className="px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download size={14} />
                  <span>{copy.code.downloadFile}</span>
                </button>
              </div>
            </div>

            {activeTab === "preview" && activeItem.previewHtml ? (
              <div className="bg-white">
                <iframe
                  title={activeItem.title}
                  srcDoc={activeItem.previewHtml}
                  sandbox="allow-scripts"
                  className="w-full h-[460px] border-0"
                />
              </div>
            ) : (
              <pre className="p-5 bg-[#0A0E1A] text-slate-100 overflow-x-auto text-xs sm:text-sm font-mono leading-relaxed max-h-[460px]">
                <code>{activeItem.code}</code>
              </pre>
            )}

            {activeItem.explanation && (
              <div className="p-5 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  {copy.code.explanationHeading}
                </h4>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
                  {activeItem.explanation}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="h-full min-h-[380px] rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 flex flex-col items-center justify-center p-8 text-center">
            <Code2 size={36} className="text-slate-400 dark:text-slate-600 mb-3" />
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
              {copy.code.emptyState}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
