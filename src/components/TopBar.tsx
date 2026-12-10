import { Download, Loader2 } from "lucide-react";

interface TopBarProps {
  onExportPrimary: () => void;
  isExporting: boolean;
  hasLocalVideo: boolean;
  exportProgress: number;
}

export function TopBar({
  onExportPrimary,
  isExporting,
  hasLocalVideo,
  exportProgress,
}: TopBarProps) {
  return (
    <header className="border-b border-[#222d42] bg-[#0b0f17]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <a
          href="#studio-stage"
          className="shrink-0 whitespace-nowrap text-lg font-extrabold tracking-tight text-[#f3f6fb]"
        >
          ستۆدیۆی ژێرنووسی کوردی
        </a>

        <nav
          aria-label="بەشەکانی ستۆدیۆ"
          className="hidden items-center gap-6 text-sm font-medium text-[#9fb0cb] md:flex"
        >
          <a
            href="#studio-stage"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#f3f6fb]"
          >
            پەخشکەر و بارکردن
          </a>
          <a
            href="#style-controls"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#f3f6fb]"
          >
            دیزاینی ژێرنووس
          </a>
          <a
            href="#subtitle-timeline"
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#f3f6fb]"
          >
            دەق و کاتەکان
          </a>
        </nav>

        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onExportPrimary}
            disabled={isExporting}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="tabular-nums">
                  تۆمارکردن {exportProgress}%
                </span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>
                  {hasLocalVideo
                    ? "داگرتنی ڤیدیۆ (WebM)"
                    : "داگرتنی فایلی SRT"}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
