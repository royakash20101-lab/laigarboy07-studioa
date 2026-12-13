import {
  Copy,
  Download,
  Image as ImageIcon,
  Info,
  Loader2,
  Wand2,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { StudioStrings } from "../i18n";
import {
  downloadTextFile,
  exportSvgAsPng,
  generateStudioImage,
  svgToDataUri,
} from "../lib/studioApi";
import type { GeneratedArtwork, StudioLanguage } from "../types";

const STYLES = [
  "Editorial Vector",
  "Minimalist",
  "Poster Art",
  "Geometric",
  "Watercolor Vector",
  "Architectural",
];

const RATIOS = ["1:1", "16:9", "4:3", "9:16"];

interface ImageWorkspaceProps {
  artworks: GeneratedArtwork[];
  setArtworks: React.Dispatch<React.SetStateAction<GeneratedArtwork[]>>;
  language: StudioLanguage;
  copy: StudioStrings;
  initialPrompt: string;
  onConsumeInitialPrompt: () => void;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

export function ImageWorkspace({
  artworks,
  setArtworks,
  language,
  copy,
  initialPrompt,
  onConsumeInitialPrompt,
  onNotify,
}: ImageWorkspaceProps) {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState(STYLES[0]);
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [loading, setLoading] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(artworks[0]?.id ?? null);

  const active = artworks.find((a) => a.id === selectedId) ?? artworks[0] ?? null;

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
      const result = await generateStudioImage({
        prompt: clean,
        style,
        aspectRatio,
        uiLanguage: language,
      });

      const created: GeneratedArtwork = {
        id: crypto.randomUUID(),
        prompt: clean,
        title: result.title,
        designNotes: result.designNotes,
        refinedPrompt: result.refinedPrompt,
        palette: result.palette,
        aspectRatio: result.aspectRatio,
        style: result.style,
        width: result.width,
        height: result.height,
        svg: result.svg,
        createdAt: Date.now(),
      };

      setArtworks((prev) => [created, ...prev].slice(0, 12));
      setSelectedId(created.id);
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Image generation failed."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleExportPng() {
    if (!active || exportingPng) return;
    setExportingPng(true);
    try {
      const slug = active.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "artwork";
      await exportSvgAsPng(active.svg, active.width, active.height, `${slug}.png`);
      onNotify(
        "success",
        language === "Hindi" ? "HD PNG डाउनलोड हो गया।" : "HD PNG exported."
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to export PNG."
      );
    } finally {
      setExportingPng(false);
    }
  }

  function handleExportSvg() {
    if (!active) return;
    const slug = active.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "artwork";
    downloadTextFile(`${slug}.svg`, active.svg, "image/svg+xml;charset=utf-8");
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624]">
            <div className="flex items-center gap-3 mb-2">
              <ImageIcon className="text-violet-600 dark:text-violet-400" size={22} />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {copy.image.title}
              </h2>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              {copy.image.subtitle}
            </p>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={copy.image.placeholder}
              rows={4}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090B12] p-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-violet-500 resize-y"
            />

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                {copy.image.styleLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {STYLES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStyle(s)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      style === s
                        ? "bg-violet-600 border-violet-600 text-white"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090B12] text-slate-700 dark:text-slate-300 hover:border-violet-500/50"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                {copy.image.ratioLabel}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {RATIOS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAspectRatio(r)}
                    className={`py-2 rounded-xl text-xs font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      aspectRatio === r
                        ? "bg-violet-600 border-violet-600 text-white"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090B12] text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={loading || !prompt.trim()}
              onClick={() => void handleGenerate()}
              className="mt-5 w-full py-3 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-45 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {loading ? <Loader2 size={17} className="animate-spin" /> : <Wand2 size={17} />}
              <span>{loading ? copy.image.generating : copy.image.generate}</span>
            </button>

            <div className="mt-4 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-4 border-t border-slate-100 dark:border-slate-800/80">
              <Info size={15} className="shrink-0 mt-0.5 text-slate-400" />
              <p>{copy.image.tierNote}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {active ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] overflow-hidden">
              <div className="bg-slate-100 dark:bg-[#090B12] p-4 sm:p-6 flex items-center justify-center min-h-[340px]">
                <img
                  src={svgToDataUri(active.svg)}
                  alt={active.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[460px] w-auto max-w-full rounded-xl border border-slate-200 dark:border-slate-800 object-contain"
                />
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {active.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                      {active.style} · {active.aspectRatio} · {active.width}×{active.height}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportSvg}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-violet-500/60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Download size={14} />
                      <span>{copy.image.downloadSvg}</span>
                    </button>
                    <button
                      type="button"
                      disabled={exportingPng}
                      onClick={() => void handleExportPng()}
                      className="px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {exportingPng ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Download size={14} />
                      )}
                      <span>{copy.image.downloadPng}</span>
                    </button>
                  </div>
                </div>

                {active.designNotes && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {active.designNotes}
                  </p>
                )}

                {active.palette.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {active.palette.map((hex, i) => (
                      <button
                        key={`${hex}-${i}`}
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(hex);
                            onNotify("success", `${hex} ${copy.chat.copied}`);
                          } catch {
                            /* ignore */
                          }
                        }}
                        className="inline-flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-400 cursor-pointer"
                      >
                        <span
                          className="w-4 h-4 rounded border border-slate-300 dark:border-slate-700"
                          style={{ backgroundColor: hex }}
                        />
                        <span>{hex}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {active.refinedPrompt}
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(active.refinedPrompt);
                        onNotify("success", copy.chat.copied);
                      } catch {
                        /* ignore */
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Copy size={13} />
                    <span>{copy.image.copyPrompt}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[380px] rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 flex flex-col items-center justify-center p-8 text-center">
              <ImageIcon size={36} className="text-slate-400 dark:text-slate-600 mb-3" />
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
                {copy.image.emptyState}
              </p>
            </div>
          )}
        </div>
      </div>

      {artworks.length > 1 && (
        <section className="pt-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            {copy.image.galleryTitle}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {artworks.map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => setSelectedId(art.id)}
                className={`group rounded-xl overflow-hidden border text-left transition-colors cursor-pointer bg-white dark:bg-[#111624] ${
                  active?.id === art.id
                    ? "border-violet-600"
                    : "border-slate-200 dark:border-slate-800 hover:border-violet-500/50"
                }`}
              >
                <div className="aspect-square bg-slate-100 dark:bg-[#090B12] overflow-hidden">
                  <img
                    src={svgToDataUri(art.svg)}
                    alt={art.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-2 text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                  {art.title}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
