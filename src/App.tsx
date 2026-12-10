import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Info,
  Loader2,
  Play,
  Sparkles,
  Upload,
  Youtube,
} from "lucide-react";
import { CueEditorPanel } from "./components/CueEditorPanel";
import { StyleControls } from "./components/StyleControls";
import { TopBar } from "./components/TopBar";
import {
  DEFAULT_STYLE,
  DEMO_CUES,
  type InputMode,
  type SubtitleCue,
  type SubtitleStyle,
} from "./types";
import {
  buildSrtContent,
  createDemoVideoUrl,
  exportSubtitledVideo,
  extractYouTubeId,
  hexToRgba,
  makeCueId,
} from "./utils/subtitles";

type StatusKind = "info" | "loading" | "success" | "error";

interface StatusBanner {
  kind: StatusKind;
  text: string;
}

export default function App() {
  const [mode, setMode] = useState<InputMode>("upload");
  const [style, setStyle] = useState<SubtitleStyle>(DEFAULT_STYLE);
  const [cues, setCues] = useState<SubtitleCue[]>(DEMO_CUES);
  const [activeCueId, setActiveCueId] = useState<string | null>(
    DEMO_CUES[0]?.id ?? null
  );

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isDemoActive, setIsDemoActive] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [ytInput, setYtInput] = useState("");
  const [youtubeId, setYoutubeId] = useState<string | null>(null);

  const [isTranslating, setIsTranslating] = useState(false);
  const [isAdaptingDialect, setIsAdaptingDialect] = useState(false);
  const [isPolishing, setIsPolishing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const [status, setStatus] = useState<StatusBanner>({
    kind: "info",
    text: "ئامادەیە — فایلی ڤیدیۆ باربکە، لینکی یوتیوب دابنێ، یان نموونەی ئامادە تاقی بکەرەوە.",
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const setManagedVideoUrl = (nextUrl: string | null) => {
    if (objectUrlRef.current && objectUrlRef.current !== nextUrl) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    objectUrlRef.current = nextUrl;
    setVideoUrl(nextUrl);
  };

  const handleFileSelected = (file: File) => {
    if (!file.type.startsWith("video/") && !file.type.startsWith("audio/")) {
      setStatus({
        kind: "error",
        text: "تکایە تەنها فایلی ڤیدیۆ یان دەنگ هەڵبژێرە (MP4, WebM, MOV...).",
      });
      return;
    }

    const url = URL.createObjectURL(file);
    setManagedVideoUrl(url);
    setVideoFile(file);
    setIsDemoActive(false);
    setMode("upload");
    setStatus({
      kind: "info",
      text: `ڤیدیۆ بارکرا: ${file.name} — کلیک لە «وەرگێڕانی خۆکار بە کوردی» بکە.`,
    });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelected(file);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelected(file);
    }
  };

  const handleLoadDemo = async () => {
    setMode("upload");
    setVideoFile(null);
    setCues(DEMO_CUES);
    setActiveCueId(DEMO_CUES[0].id);
    setStatus({
      kind: "loading",
      text: "خەریکی ئامادەکردنی ڤیدیۆی نموونەی کارا...",
    });

    const demoUrl = await createDemoVideoUrl();
    if (demoUrl) {
      setManagedVideoUrl(demoUrl);
      setIsDemoActive(true);
      setStatus({
        kind: "success",
        text: "نموونەی ئامادە چالاک کرا — لێبدە و فۆنت و ڕەنگ و باکگراوند لەسەر ڤیدیۆکە تاقی بکەرەوە.",
      });
    } else {
      setManagedVideoUrl(null);
      setIsDemoActive(true);
      setStatus({
        kind: "info",
        text: "دەقی نموونەی ئامادە بارکرا — کلیک لە دێڕەکان بکە بۆ تاقیکردنەوەی ستایلەکان.",
      });
    }
  };

  const handleAutoTranslateVideo = async () => {
    if (!videoFile) {
      setStatus({
        kind: "error",
        text: "سەرەتا فایلی ڤیدیۆیەک هەڵبژێرە یان ڕابکێشە ناو پەخشکەرەکە.",
      });
      return;
    }

    setIsTranslating(true);
    setStatus({
      kind: "loading",
      text: "خەریکی گوێگرتن لە ڤیدیۆ و وەرگێڕانی خۆکار بۆ کوردی...",
    });

    try {
      const formData = new FormData();
      formData.append("video", videoFile);
      formData.append("dialect", style.dialect);

      const res = await fetch("/api/translate-video", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "وەرگێڕانی ڤیدیۆکە سەرکەوتوو نەبوو.");
      }

      const nextCues: SubtitleCue[] = (data.cues || []).map(
        (c: { start: number; end: number; text: string }) => ({
          id: makeCueId(),
          start: Number(c.start),
          end: Number(c.end),
          text: String(c.text),
        })
      );

      setCues(nextCues);
      setActiveCueId(nextCues[0]?.id ?? null);
      setStatus({
        kind: "success",
        text: `وەرگێڕان تەواو بوو (${nextCues.length} دێڕ). ڤیدیۆکە لێبدە تا ژێرنووسەکان ببینی.`,
      });
    } catch (err) {
      setStatus({
        kind: "error",
        text:
          err instanceof Error
            ? err.message
            : "کێشەیەک لە وەرگێڕانی ڤیدیۆ ڕوویدا.",
      });
    } finally {
      setIsTranslating(false);
    }
  };

  const handleLoadYouTube = async () => {
    const trimmed = ytInput.trim();
    const id = extractYouTubeId(trimmed);
    if (!id) {
      setStatus({
        kind: "error",
        text: "تکایە لینکێکی دروستی یوتیوب دابنێ (وەک https://www.youtube.com/watch?v=...).",
      });
      return;
    }

    setYoutubeId(id);
    setIsTranslating(true);
    setStatus({
      kind: "loading",
      text: "ڤیدیۆی یوتیوب کرایەوە — خەریکی وەرگێڕان و ئامادەکردنی ژێرنووسی کوردی...",
    });

    try {
      const res = await fetch("/api/translate-youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed, dialect: style.dialect }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "وەرگێڕانی یوتیوب سەرکەوتوو نەبوو.");
      }

      const nextCues: SubtitleCue[] = (data.cues || []).map(
        (c: { start: number; end: number; text: string }) => ({
          id: makeCueId(),
          start: Number(c.start),
          end: Number(c.end),
          text: String(c.text),
        })
      );

      setCues(nextCues);
      setActiveCueId(nextCues[0]?.id ?? null);
      setStatus({
        kind: "success",
        text: `وەرگێڕانی یوتیوب تەواو بوو (${nextCues.length} دێڕ).`,
      });
    } catch (err) {
      setStatus({
        kind: "error",
        text:
          err instanceof Error
            ? err.message
            : "نەتوانرا ژێرنووس بۆ ئەم ڤیدیۆیەی یوتیوب دروست بکرێت.",
      });
    } finally {
      setIsTranslating(false);
    }
  };

  const handleRetranslate = async (retranslateMode: "dialect" | "polish") => {
    if (!cues.length) return;
    if (retranslateMode === "dialect") setIsAdaptingDialect(true);
    else setIsPolishing(true);

    setStatus({
      kind: "loading",
      text:
        retranslateMode === "dialect"
          ? `خەریکی گۆڕینی ژێرنووسەکان بۆ ${style.dialect}...`
          : "خەریکی باشترکردنی ڕێنووس و داڕشتنی کوردی...",
    });

    try {
      const res = await fetch("/api/retranslate-cues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cues: cues.map(({ start, end, text }) => ({ start, end, text })),
          dialect: style.dialect,
          mode: retranslateMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "نوێکردنەوەی دەقەکان سەرکەوتوو نەبوو.");
      }

      const nextCues: SubtitleCue[] = (data.cues || []).map(
        (c: { start: number; end: number; text: string }) => ({
          id: makeCueId(),
          start: Number(c.start),
          end: Number(c.end),
          text: String(c.text),
        })
      );
      setCues(nextCues);
      setActiveCueId(nextCues[0]?.id ?? null);
      setStatus({
        kind: "success",
        text: "دەقە کوردییەکان بە سەرکەوتوویی نوێ کرانەوە.",
      });
    } catch (err) {
      setStatus({
        kind: "error",
        text:
          err instanceof Error
            ? err.message
            : "هەڵە لە نوێکردنەوەی دەقەکان ڕوویدا.",
      });
    } finally {
      setIsAdaptingDialect(false);
      setIsPolishing(false);
    }
  };

  const handleExportVideo = async () => {
    const videoEl = videoRef.current;
    if (!videoEl || !videoUrl) {
      setStatus({
        kind: "error",
        text: "سەرەتا ڤیدیۆیەک باربکە یان نموونەی ئامادە چالاک بکە بۆ داگرتنی WebM.",
      });
      return;
    }

    setIsExporting(true);
    setExportProgress(0);
    setStatus({
      kind: "loading",
      text: "خەریکی تۆمارکردنی ڤیدیۆ بە ژێرنووسی کوردییەوە... تکایە چاوەڕێ بە تا ڤیدیۆکە تەواو دەبێت.",
    });

    try {
      const blob = await exportSubtitledVideo({
        videoEl,
        cues,
        style,
        onProgress: setExportProgress,
      });
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = "kurdish-subtitled-video.webm";
      a.click();
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);
      setStatus({
        kind: "success",
        text: "ڤیدیۆکە بە ژێرنووسی کوردی و ستایلی خۆتەوە داگیرا!",
      });
    } catch (err) {
      setStatus({
        kind: "error",
        text:
          err instanceof Error
            ? err.message
            : "تۆمارکردنی ڤیدیۆ سەرکەوتوو نەبوو.",
      });
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  const handleDownloadSrt = () => {
    if (!cues.length) return;
    const srt = buildSrtContent(cues);
    const blob = new Blob(["\uFEFF" + srt], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kurdish-subtitles.srt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setStatus({
      kind: "success",
      text: "فایلی ژێرنووسی SRT داگیرا.",
    });
  };

  const handleCopyText = () => {
    if (!cues.length) return;
    const text = cues.map((c) => c.text).join("\n");
    navigator.clipboard?.writeText(text);
    setStatus({
      kind: "success",
      text: "هەموو دەقە کوردییەکان کۆپی کران.",
    });
  };

  const handleTimeUpdate = () => {
    const videoEl = videoRef.current;
    if (!videoEl || mode !== "upload") return;
    const t = videoEl.currentTime;
    const match = cues.find((c) => t >= c.start && t <= c.end);
    if (match) {
      setActiveCueId(match.id);
    }
  };

  const handleSelectCue = (cue: SubtitleCue) => {
    setActiveCueId(cue.id);
    if (mode === "upload" && videoRef.current && videoUrl) {
      videoRef.current.currentTime = cue.start;
    }
  };

  const handleUpdateCue = (id: string, patch: Partial<SubtitleCue>) => {
    setCues((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  };

  const handleAddCue = () => {
    const lastEnd = cues.length ? Math.max(...cues.map((c) => c.end)) : 0;
    const newCue: SubtitleCue = {
      id: makeCueId(),
      start: Number(lastEnd.toFixed(1)),
      end: Number((lastEnd + 4).toFixed(1)),
      text: "دەقی ژێرنووسی نوێ لێرە بنووسە...",
    };
    setCues((prev) => [...prev, newCue]);
    setActiveCueId(newCue.id);
  };

  const handleDeleteCue = (id: string) => {
    setCues((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (activeCueId === id) {
        setActiveCueId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const activeCue =
    cues.find((c) => c.id === activeCueId) ?? cues[0] ?? null;

  const hasLocalVideo = mode === "upload" && Boolean(videoUrl);

  return (
    <div className="min-h-screen bg-[#0b0f17] text-[#f3f6fb]">
      <TopBar
        onExportPrimary={hasLocalVideo ? handleExportVideo : handleDownloadSrt}
        isExporting={isExporting}
        hasLocalVideo={hasLocalVideo}
        exportProgress={exportProgress}
      />

      <main className="mx-auto max-w-[1360px] px-4 py-5 sm:px-6">
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
          {/* Primary Column: Cinema Stage, Input Mode & Live Styling */}
          <div className="space-y-5">
            <section
              id="studio-stage"
              className="rounded-xl border border-[#222d42] bg-[#131a26] p-4 sm:p-5"
            >
              {/* Mode Switch & Title */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-lg font-extrabold text-[#f3f6fb]">
                    پەخشکەری ڤیدیۆ و وەرگێڕانی خۆکار
                  </h1>
                  <p className="mt-0.5 text-xs text-[#9fb0cb]">
                    کوردیی ناوەندی (سۆرانی) و باکووری (بادینی)
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    فۆنتی کوردی و داگرتنی ڕاستەوخۆ
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label="شێوازی هێنانی ڤیدیۆ"
                  className="flex items-center gap-1 rounded-lg border border-[#222d42] bg-[#0b0f17] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "upload"}
                    onClick={() => setMode("upload")}
                    className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                      mode === "upload"
                        ? "bg-blue-600 text-white"
                        : "text-[#9fb0cb] hover:text-[#f3f6fb]"
                    }`}
                  >
                    <Film className="h-3.5 w-3.5" />
                    <span>١. بارکردنی ڤیدیۆ</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "youtube"}
                    onClick={() => setMode("youtube")}
                    className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                      mode === "youtube"
                        ? "bg-blue-600 text-white"
                        : "text-[#9fb0cb] hover:text-[#f3f6fb]"
                    }`}
                  >
                    <Youtube className="h-3.5 w-3.5" />
                    <span>٢. لینکی یوتیوب</span>
                  </button>
                </div>
              </div>

              {/* Input Controls */}
              {mode === "upload" ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`mb-4 rounded-xl border border-dashed p-3.5 transition-colors ${
                    isDragging
                      ? "border-blue-400 bg-blue-950/25"
                      : "border-[#2a3750] bg-[#1a2334]/60"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*,audio/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#344463] bg-[#1a2334] px-3.5 py-2 text-xs font-bold text-[#f3f6fb] transition-colors hover:border-blue-500"
                      >
                        <Upload className="h-4 w-4 text-blue-400" />
                        <span>هەڵبژاردنی فایلی ڤیدیۆ</span>
                      </button>
                      <span className="truncate text-xs text-[#9fb0cb]">
                        {videoFile
                          ? videoFile.name
                          : isDemoActive
                            ? "ڤیدیۆی نموونەی ئامادە"
                            : "فایلێک هەڵبژێرە یان بیهێنە ئێرە (تا ١٠٠MB)"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAutoTranslateVideo}
                        disabled={isTranslating || !videoFile}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isTranslating ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Sparkles className="h-4 w-4" />
                        )}
                        <span>وەرگێڕانی خۆکار بە کوردی</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleLoadDemo}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2a3750] px-3 py-2 text-xs font-semibold text-[#cbd5e1] transition-colors hover:border-[#3b4c6b] hover:text-white"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>نموونەی ئامادە</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mb-4 flex flex-wrap gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    value={ytInput}
                    onChange={(e) => setYtInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="min-w-[220px] flex-1 rounded-lg border border-[#2a3750] bg-[#1a2334] px-3 py-2 text-left text-sm text-[#f3f6fb] placeholder:text-[#64748b] focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleLoadYouTube}
                    disabled={isTranslating}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isTranslating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    <span>کردنەوەی ڤیدیۆ و وەرگێڕان</span>
                  </button>
                </div>
              )}

              {/* 16:9 Cinema Stage */}
              <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl border border-[#253147] bg-[#05070c]">
                {mode === "upload" ? (
                  videoUrl ? (
                    <video
                      ref={videoRef}
                      src={videoUrl}
                      controls
                      playsInline
                      onTimeUpdate={handleTimeUpdate}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center px-6 text-center">
                      <Film className="mb-2.5 h-10 w-10 text-[#3b4c6b]" />
                      <p className="text-sm font-semibold text-[#cbd5e1]">
                        پەخشکەری ڤیدیۆ ئامادەیە
                      </p>
                      <p className="mt-1 text-xs text-[#64748b]">
                        فایلی ڤیدیۆ باربکە یان کلیک لە «نموونەی ئامادە» بکە بۆ بینینی ژێرنووسی زیندوو
                      </p>
                    </div>
                  )
                ) : youtubeId ? (
                  <iframe
                    title="YouTube video player"
                    src={`https://www.youtube.com/embed/${youtubeId}`}
                    allow="autoplay; encrypted-media"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center px-6 text-center">
                    <Youtube className="mb-2.5 h-10 w-10 text-[#3b4c6b]" />
                    <p className="text-sm font-semibold text-[#cbd5e1]">
                      لینکی ڤیدیۆی یوتیوب لە سەرەوە دابنێ
                    </p>
                    <p className="mt-1 text-xs text-[#64748b]">
                      ڤیدیۆکە لێرە دەکرێتەوە لەگەڵ ژێرنووسی کوردی
                    </p>
                  </div>
                )}

                {/* Live Kurdish Subtitle Overlay */}
                {activeCue && (
                  <div
                    className="pointer-events-none absolute right-[6%] left-[6%] z-10 text-center transition-all duration-150"
                    style={{ bottom: `${style.bottomPct}%` }}
                  >
                    <div
                      dir="rtl"
                      className="inline-block max-w-full break-words px-4 py-1.5 leading-snug"
                      style={{
                        fontFamily: style.fontFamily,
                        fontSize: `${style.fontSize}px`,
                        fontWeight: style.bold ? 700 : 400,
                        color: style.textColor,
                        backgroundColor: hexToRgba(
                          style.bgColor,
                          style.bgAlpha
                        ),
                        borderRadius: `${style.radius}px`,
                        textShadow: style.shadow
                          ? "0 2px 6px rgba(0, 0, 0, 0.85)"
                          : "none",
                      }}
                    >
                      {activeCue.text}
                    </div>
                  </div>
                )}
              </div>

              {/* Status Banner (semantic icon + text, never hue-only) */}
              <div
                role="status"
                aria-live="polite"
                className={`mt-3.5 flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                  status.kind === "error"
                    ? "border-red-500/40 bg-red-950/30 text-red-200"
                    : status.kind === "success"
                      ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"
                      : status.kind === "loading"
                        ? "border-blue-500/40 bg-blue-950/30 text-blue-200"
                        : "border-[#253147] bg-[#1a2334] text-[#cbd5e1]"
                }`}
              >
                {status.kind === "error" ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                ) : status.kind === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : status.kind === "loading" ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-400" />
                ) : (
                  <Info className="h-4 w-4 shrink-0 text-[#9fb0cb]" />
                )}
                <span>{status.text}</span>
              </div>
            </section>

            {/* Live Styling Panel */}
            <StyleControls
              style={style}
              onChange={setStyle}
              onAdaptDialect={() => handleRetranslate("dialect")}
              isAdapting={isAdaptingDialect}
              hasCues={cues.length > 0}
            />
          </div>

          {/* Secondary Column: Cue List & Inline Editor */}
          <CueEditorPanel
            cues={cues}
            activeCueId={activeCueId}
            onSelectCue={handleSelectCue}
            onUpdateCue={handleUpdateCue}
            onAddCue={handleAddCue}
            onDeleteCue={handleDeleteCue}
            onDownloadSrt={handleDownloadSrt}
            onCopyText={handleCopyText}
            onPolishCues={() => handleRetranslate("polish")}
            isPolishing={isPolishing}
          />
        </div>
      </main>
    </div>
  );
}
