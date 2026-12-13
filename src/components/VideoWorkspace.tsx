import {
  Clapperboard,
  Download,
  Info,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Video as VideoIcon,
  Volume2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { StudioStrings } from "../i18n";
import {
  downloadTextFile,
  generateStudioVideo,
  svgToDataUri,
  synthesizeSpeech,
} from "../lib/studioApi";
import type {
  GeneratedStoryboard,
  StudioLanguage,
  VoicePersona,
} from "../types";

const MOODS = [
  "Cinematic",
  "Documentary",
  "Dreamlike",
  "Tech Showcase",
  "Adventure",
  "Noir",
];

interface VideoWorkspaceProps {
  storyboards: GeneratedStoryboard[];
  setStoryboards: React.Dispatch<React.SetStateAction<GeneratedStoryboard[]>>;
  language: StudioLanguage;
  voice: VoicePersona;
  copy: StudioStrings;
  onNotify: (type: "success" | "error" | "info", text: string) => void;
}

export function VideoWorkspace({
  storyboards,
  setStoryboards,
  language,
  voice,
  copy,
  onNotify,
}: VideoWorkspaceProps) {
  const [prompt, setPrompt] = useState("");
  const [mood, setMood] = useState(MOODS[0]);
  const [aspectRatio, setAspectRatio] = useState<"16:9" | "9:16">("16:9");
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(
    storyboards[0]?.id ?? null
  );
  const [sceneIdx, setSceneIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [narrating, setNarrating] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const active =
    storyboards.find((s) => s.id === selectedId) ?? storyboards[0] ?? null;
  const activeScene = active?.scenes[sceneIdx] ?? active?.scenes[0] ?? null;

  useEffect(() => {
    setSceneIdx(0);
    setPlaying(false);
    audioRef.current?.pause();
    setNarrating(false);
  }, [active?.id]);

  useEffect(() => {
    if (!playing || !active || active.scenes.length === 0) return;
    const durationMs = (active.scenes[sceneIdx]?.durationSec ?? 5) * 1000;
    const timer = window.setTimeout(() => {
      if (sceneIdx + 1 < active.scenes.length) {
        setSceneIdx((prev) => prev + 1);
      } else {
        setPlaying(false);
      }
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, [playing, sceneIdx, active]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  async function handleGenerate() {
    const clean = prompt.trim();
    if (!clean || loading) return;
    setLoading(true);
    setPlaying(false);
    try {
      const result = await generateStudioVideo({
        prompt: clean,
        aspectRatio,
        mood,
        uiLanguage: language,
      });

      const created: GeneratedStoryboard = {
        id: crypto.randomUUID(),
        prompt: clean,
        title: result.title,
        summary: result.summary,
        mood: result.mood,
        aspectRatio: result.aspectRatio,
        width: result.width,
        height: result.height,
        scenes: result.scenes,
        createdAt: Date.now(),
      };

      setStoryboards((prev) => [created, ...prev].slice(0, 10));
      setSelectedId(created.id);
      setSceneIdx(0);
      setPlaying(true);
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Storyboard generation failed."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSpeakScene() {
    if (!activeScene) return;
    if (narrating) {
      audioRef.current?.pause();
      audioRef.current = null;
      setNarrating(false);
      return;
    }

    setLoadingAudio(true);
    try {
      const { audioBase64, mimeType } = await synthesizeSpeech({
        text: activeScene.narration,
        voice,
        language,
      });
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audioRef.current = audio;
      setNarrating(true);
      audio.onended = () => setNarrating(false);
      audio.onerror = () => setNarrating(false);
      await audio.play();
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Voiceover synthesis failed."
      );
    } finally {
      setLoadingAudio(false);
    }
  }

  function handleExportScript() {
    if (!active) return;
    const lines = [
      `${active.title}`,
      `${active.summary}`,
      `Format: ${active.aspectRatio} | Mood: ${active.mood}`,
      "",
      ...active.scenes.flatMap((s) => [
        `--- Scene ${s.sceneNumber}: ${s.title} (${s.durationSec}s, ${s.cameraMotion}) ---`,
        `Narration: ${s.narration}`,
        `Visual Notes: ${s.visualNotes}`,
        "",
      ]),
    ];
    const slug =
      active.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") || "storyboard";
    downloadTextFile(`${slug}-script.txt`, lines.join("\n"));
  }

  const motionClass =
    playing && activeScene
      ? activeScene.cameraMotion === "zoom-out"
        ? "motion-zoom-out"
        : activeScene.cameraMotion === "pan-left"
        ? "motion-pan-left"
        : activeScene.cameraMotion === "pan-right"
        ? "motion-pan-right"
        : "motion-zoom-in"
      : "";

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624]">
            <div className="flex items-center gap-3 mb-2">
              <VideoIcon className="text-violet-600 dark:text-violet-400" size={22} />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {copy.video.title}
              </h2>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              {copy.video.subtitle}
            </p>

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={copy.video.placeholder}
              rows={4}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090B12] p-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-violet-500 resize-y"
            />

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                {copy.video.moodLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(m)}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      mood === m
                        ? "bg-violet-600 border-violet-600 text-white"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090B12] text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                {copy.video.ratioLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["16:9", "9:16"] as const).map((r) => (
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
                    {r === "16:9" ? "16:9 Landscape" : "9:16 Vertical"}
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
              {loading ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Clapperboard size={17} />
              )}
              <span>{loading ? copy.video.generating : copy.video.generate}</span>
            </button>

            <div className="mt-4 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-4 border-t border-slate-100 dark:border-slate-800/80">
              <Info size={15} className="shrink-0 mt-0.5 text-slate-400" />
              <p>{copy.video.tierNote}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {active && activeScene ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111624] overflow-hidden">
              <div className="bg-[#090B12] p-4 flex items-center justify-center">
                <div
                  className={`relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950 ${
                    active.aspectRatio === "9:16"
                      ? "w-full max-w-[300px] aspect-[9/16]"
                      : "w-full aspect-video"
                  }`}
                >
                  <img
                    key={`${active.id}-${sceneIdx}-${playing ? "play" : "idle"}`}
                    src={svgToDataUri(activeScene.svg)}
                    alt={activeScene.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${motionClass}`}
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 sm:p-5 text-white">
                    <div className="text-xs text-slate-300 font-mono tabular-nums mb-1">
                      {copy.video.sceneLabel} {activeScene.sceneNumber}/{active.scenes.length} ·{" "}
                      {activeScene.title} · {activeScene.durationSec}s
                    </div>
                    <p className="text-sm sm:text-[15px] leading-snug font-medium">
                      {activeScene.narration}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPlaying((p) => !p)}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {playing ? <Pause size={14} /> : <Play size={14} />}
                      <span>{playing ? copy.video.pause : copy.video.play}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSceneIdx(0);
                        setPlaying(true);
                      }}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-violet-500/60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw size={14} />
                      <span>{copy.video.restart}</span>
                    </button>
                    <button
                      type="button"
                      disabled={loadingAudio}
                      onClick={() => void handleSpeakScene()}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-violet-500/60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {loadingAudio ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : narrating ? (
                        <Square size={13} />
                      ) : (
                        <Volume2 size={14} />
                      )}
                      <span>
                        {narrating ? copy.chat.stopAudio : copy.video.speakNarration}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportScript}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-violet-500/60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download size={14} />
                    <span>{copy.video.exportScript}</span>
                  </button>
                </div>

                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    {active.title}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    {active.summary}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {active.scenes.map((scene, idx) => (
                    <button
                      key={scene.sceneNumber}
                      type="button"
                      onClick={() => {
                        setSceneIdx(idx);
                        setPlaying(false);
                      }}
                      className={`rounded-xl overflow-hidden border text-left transition-colors cursor-pointer ${
                        idx === sceneIdx
                          ? "border-violet-600"
                          : "border-slate-200 dark:border-slate-800 hover:border-violet-500/50"
                      }`}
                    >
                      <div className="aspect-video bg-slate-950 overflow-hidden">
                        <img
                          src={svgToDataUri(scene.svg)}
                          alt={scene.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-2">
                        <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                          0{scene.sceneNumber} · {scene.durationSec}s
                        </div>
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                          {scene.title}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[380px] rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 flex flex-col items-center justify-center p-8 text-center">
              <Clapperboard size={36} className="text-slate-400 dark:text-slate-600 mb-3" />
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
                {copy.video.emptyState}
              </p>
            </div>
          )}
        </div>
      </div>

      {storyboards.length > 1 && (
        <section className="pt-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            {copy.video.galleryTitle}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {storyboards.map((sb) => (
              <button
                key={sb.id}
                type="button"
                onClick={() => setSelectedId(sb.id)}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer bg-white dark:bg-[#111624] ${
                  active?.id === sb.id
                    ? "border-violet-600"
                    : "border-slate-200 dark:border-slate-800 hover:border-violet-500/50"
                }`}
              >
                <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                  {sb.title}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
                  {sb.mood} · {sb.aspectRatio} · {sb.scenes.length} scenes
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
