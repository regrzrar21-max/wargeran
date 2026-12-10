import type { SubtitleCue, SubtitleStyle } from "../types";

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) {
    return `rgba(0, 0, 0, ${alpha})`;
  }
  const r = parseInt(clean.substring(0, 2), 16) || 0;
  const g = parseInt(clean.substring(2, 4), 16) || 0;
  const b = parseInt(clean.substring(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function formatSrtTimestamp(sec: number): string {
  const clamped = Math.max(0, sec);
  const ms = Math.floor((clamped % 1) * 1000);
  const s = Math.floor(clamped % 60);
  const m = Math.floor((clamped / 60) % 60);
  const h = Math.floor(clamped / 3600);
  const pad = (n: number, len = 2) => String(n).padStart(len, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms, 3)}`;
}

export function formatShortTime(sec: number): string {
  const clamped = Math.max(0, sec);
  const m = Math.floor(clamped / 60);
  const s = (clamped % 60).toFixed(1).padStart(4, "0");
  return `${String(m).padStart(2, "0")}:${s}`;
}

export function buildSrtContent(cues: SubtitleCue[]): string {
  return cues
    .map(
      (c, i) =>
        `${i + 1}\n${formatSrtTimestamp(c.start)} --> ${formatSrtTimestamp(c.end)}\n${c.text}\n`
    )
    .join("\n");
}

export function extractYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([\w-]{11})/
  );
  return match ? match[1] : null;
}

export function makeCueId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `cue-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Generates a playable 12-second 720p WebM demo video using an offscreen canvas
 * so the demo mode works end-to-end with real video playback, seeking, and export.
 */
export async function createDemoVideoUrl(): Promise<string | null> {
  if (
    typeof document === "undefined" ||
    typeof MediaRecorder === "undefined" ||
    !HTMLCanvasElement.prototype.captureStream
  ) {
    return null;
  }

  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : MediaRecorder.isTypeSupported("video/webm")
      ? "video/webm"
      : "";

  if (!mimeType) return null;

  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, { mimeType });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise<string | null>((resolve) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: "video/webm" });
      resolve(URL.createObjectURL(blob));
    };

    recorder.start();
    const durationMs = 12000;
    const startTime = performance.now();

    const renderFrame = () => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(1, elapsed / durationMs);

      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, "#0b1220");
      grad.addColorStop(0.5, "#17253f");
      grad.addColorStop(1, "#0c1629");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle animated acoustic bars to represent spoken dialogue
      const barCount = 28;
      const barWidth = 10;
      const gap = 12;
      const totalW = barCount * barWidth + (barCount - 1) * gap;
      const startX = (canvas.width - totalW) / 2;
      const centerY = canvas.height * 0.44;

      for (let i = 0; i < barCount; i++) {
        const wave =
          Math.sin(elapsed * 0.005 + i * 0.55) * 0.5 +
          Math.cos(elapsed * 0.003 - i * 0.3) * 0.5;
        const barH = 20 + Math.abs(wave) * 95;
        ctx.fillStyle = "rgba(96, 165, 250, 0.55)";
        ctx.beginPath();
        ctx.roundRect(
          startX + i * (barWidth + gap),
          centerY - barH / 2,
          barWidth,
          barH,
          5
        );
        ctx.fill();
      }

      // Clean progress track at top
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(48, 36, canvas.width - 96, 4);
      ctx.fillStyle = "#3b82f6";
      ctx.fillRect(48, 36, (canvas.width - 96) * progress, 4);

      if (elapsed < durationMs) {
        requestAnimationFrame(renderFrame);
      } else {
        recorder.stop();
      }
    };

    renderFrame();
  });
}

function wrapRtlLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export async function exportSubtitledVideo(options: {
  videoEl: HTMLVideoElement;
  cues: SubtitleCue[];
  style: SubtitleStyle;
  onProgress?: (pct: number) => void;
}): Promise<Blob> {
  const { videoEl, cues, style, onProgress } = options;

  if (typeof MediaRecorder === "undefined") {
    throw new Error("ئەم وێبگەڕە پشتگیری تۆمارکردنی ڤیدیۆی WebM ناکات.");
  }

  const canvas = document.createElement("canvas");
  canvas.width = videoEl.videoWidth || 1280;
  canvas.height = videoEl.videoHeight || 720;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("نەتوانرا کانڤاس بۆ تۆمارکردن ئامادە بکرێت.");
  }

  const stream = canvas.captureStream(30);
  const captureFn = (
    videoEl as HTMLVideoElement & { captureStream?: () => MediaStream }
  ).captureStream;
  if (typeof captureFn === "function") {
    const vStream = captureFn.call(videoEl);
    vStream.getAudioTracks().forEach((track) => stream.addTrack(track));
  }

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
    ? "video/webm;codecs=vp9,opus"
    : MediaRecorder.isTypeSupported("video/webm")
      ? "video/webm"
      : "";

  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType })
    : new MediaRecorder(stream);

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => {
      reject(new Error("کێشەیەک لە تۆمارکردنی ڤیدیۆکە ڕوویدا."));
    };

    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: "video/webm" }));
    };

    videoEl.currentTime = 0;
    recorder.start();

    videoEl
      .play()
      .then(() => {
        const drawFrame = () => {
          if (videoEl.ended || videoEl.paused) {
            if (recorder.state !== "inactive") {
              recorder.stop();
            }
            return;
          }

          ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

          const t = videoEl.currentTime;
          if (videoEl.duration > 0 && onProgress) {
            onProgress(Math.min(100, Math.round((t / videoEl.duration) * 100)));
          }

          const active = cues.find((c) => t >= c.start && t <= c.end);
          if (active) {
            const scaleFactor = canvas.height / 540;
            const scaledSize = Math.max(16, Math.round(style.fontSize * scaleFactor));
            const fontWeight = style.bold ? "700" : "400";

            ctx.save();
            ctx.direction = "rtl";
            ctx.font = `${fontWeight} ${scaledSize}px ${style.fontFamily}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            const maxTextW = canvas.width * 0.82;
            const lines = wrapRtlLines(ctx, active.text, maxTextW);
            const lineHeight = scaledSize * 1.4;
            const longestLineW = lines.reduce(
              (max, line) => Math.max(max, ctx.measureText(line).width),
              0
            );

            const padX = scaledSize * 0.75;
            const padY = scaledSize * 0.45;
            const boxW = Math.min(canvas.width * 0.9, longestLineW + padX * 2);
            const boxH = lines.length * lineHeight + padY * 2;
            const boxX = (canvas.width - boxW) / 2;
            const boxY = canvas.height * (1 - style.bottomPct / 100) - boxH;

            if (style.bgAlpha > 0) {
              ctx.fillStyle = hexToRgba(style.bgColor, style.bgAlpha);
              ctx.beginPath();
              ctx.roundRect(boxX, boxY, boxW, boxH, style.radius * scaleFactor);
              ctx.fill();
            }

            if (style.shadow) {
              ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
              ctx.shadowBlur = 6 * scaleFactor;
              ctx.shadowOffsetY = 2 * scaleFactor;
            }

            ctx.fillStyle = style.textColor;
            lines.forEach((line, idx) => {
              const lineY = boxY + padY + lineHeight * (idx + 0.5);
              ctx.fillText(line, canvas.width / 2, lineY);
            });
            ctx.restore();
          }

          requestAnimationFrame(drawFrame);
        };

        drawFrame();
      })
      .catch((err) => {
        if (recorder.state !== "inactive") recorder.stop();
        reject(err);
      });
  });
}
