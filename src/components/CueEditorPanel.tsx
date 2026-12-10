import { useState } from "react";
import {
  Check,
  Copy,
  FileDown,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { SubtitleCue } from "../types";
import { formatShortTime } from "../utils/subtitles";

interface CueEditorPanelProps {
  cues: SubtitleCue[];
  activeCueId: string | null;
  onSelectCue: (cue: SubtitleCue) => void;
  onUpdateCue: (id: string, patch: Partial<SubtitleCue>) => void;
  onAddCue: () => void;
  onDeleteCue: (id: string) => void;
  onDownloadSrt: () => void;
  onCopyText: () => void;
  onPolishCues: () => void;
  isPolishing: boolean;
}

export function CueEditorPanel({
  cues,
  activeCueId,
  onSelectCue,
  onUpdateCue,
  onAddCue,
  onDeleteCue,
  onDownloadSrt,
  onCopyText,
  onPolishCues,
  isPolishing,
}: CueEditorPanelProps) {
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const filtered = query.trim()
    ? cues.filter((c) =>
        c.text.toLowerCase().includes(query.trim().toLowerCase())
      )
    : cues;

  const totalDuration = cues.length
    ? Math.max(...cues.map((c) => c.end))
    : 0;

  const handleCopy = () => {
    onCopyText();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <aside
      id="subtitle-timeline"
      className="flex h-full flex-col rounded-xl border border-[#222d42] bg-[#131a26] p-4 sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#222d42] pb-3">
        <div>
          <h2 className="text-base font-bold text-[#f3f6fb]">
            دەق و کاتەکانی ژێرنووس
          </h2>
          <p className="mt-0.5 text-xs text-[#9fb0cb] tabular-nums">
            <span>{cues.length} دێڕ</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>کۆی ماوە {formatShortTime(totalDuration)}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onAddCue}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-blue-500"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>دێڕی نوێ</span>
        </button>
      </div>

      {/* Action toolbar */}
      <div className="mb-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onDownloadSrt}
          disabled={!cues.length}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2a3750] bg-[#1a2334] px-3 py-1.5 text-xs font-semibold text-[#f3f6fb] transition-colors hover:border-[#3b4c6b] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FileDown className="h-3.5 w-3.5 text-emerald-400" />
          <span>داگرتنی SRT</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          disabled={!cues.length}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2a3750] bg-[#1a2334] px-3 py-1.5 text-xs font-semibold text-[#f3f6fb] transition-colors hover:border-[#3b4c6b] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>کۆپی کرا</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-[#9fb0cb]" />
              <span>کۆپیکردنی دەق</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onPolishCues}
          disabled={!cues.length || isPolishing}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2a3750] bg-[#1a2334] px-3 py-1.5 text-xs font-semibold text-blue-300 transition-colors hover:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPolishing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          <span>باشترکردنی دەق</span>
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="گەڕان لە ناو ژێرنووسەکاندا..."
          className="w-full rounded-lg border border-[#2a3750] bg-[#1a2334] py-2 pr-9 pl-3 text-xs text-[#f3f6fb] placeholder:text-[#64748b] focus:border-blue-500 focus:outline-none"
        />
      </div>

      {/* Cues List */}
      <div className="studio-scroll flex-1 space-y-2.5 overflow-y-auto pl-1 lg:max-h-[680px]">
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#2a3750] px-4 py-10 text-center">
            <p className="text-sm font-semibold text-[#cbd5e1]">
              {cues.length === 0
                ? "هیچ ژێرنووسێک نییە"
                : "هیچ دێڕێک لەگەڵ گەڕانەکەت نەگونجا"}
            </p>
            <p className="mt-1 text-xs text-[#9fb0cb]">
              {cues.length === 0
                ? "ڤیدیۆیەک باربکە و وەریبگێڕە، یان دێڕێکی نوێ زیاد بکە."
                : "وشەیەکی تر بنووسە یان گەڕانەکە پاک بکەرەوە."}
            </p>
          </div>
        ) : (
          filtered.map((cue, index) => {
            const isActive = cue.id === activeCueId;
            return (
              <div
                key={cue.id}
                onClick={() => onSelectCue(cue)}
                className={`cursor-pointer rounded-lg border p-3 transition-colors ${
                  isActive
                    ? "border-blue-500 bg-blue-950/30"
                    : "border-[#253147] bg-[#1a2334] hover:border-[#374868]"
                }`}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-[#9fb0cb]">
                    <span className="font-mono tabular-nums text-[#60a5fa]">
                      #{String(index + 1).padStart(2, "0")}
                    </span>
                    <div
                      className="flex items-center gap-1 font-mono text-[11px] tabular-nums"
                      dir="ltr"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        aria-label="کاتی دەستپێک"
                        value={cue.start}
                        onChange={(e) =>
                          onUpdateCue(cue.id, {
                            start: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-16 rounded border border-[#2a3750] bg-[#131a26] px-1.5 py-0.5 text-center text-[#93c5fd] focus:border-blue-500 focus:outline-none"
                      />
                      <span className="text-[#64748b]">→</span>
                      <input
                        type="number"
                        step="0.5"
                        min={0.5}
                        aria-label="کاتی کۆتایی"
                        value={cue.end}
                        onChange={(e) =>
                          onUpdateCue(cue.id, {
                            end: Math.max(
                              cue.start + 0.5,
                              Number(e.target.value) || cue.start + 1
                            ),
                          })
                        }
                        className="w-16 rounded border border-[#2a3750] bg-[#131a26] px-1.5 py-0.5 text-center text-[#93c5fd] focus:border-blue-500 focus:outline-none"
                      />
                      <span className="text-[#64748b]">s</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="سڕینەوەی دێڕ"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteCue(cue.id);
                    }}
                    className="cursor-pointer rounded p-1 text-[#9fb0cb] transition-colors hover:bg-red-500/15 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={cue.text}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    onUpdateCue(cue.id, { text: e.target.value })
                  }
                  className="w-full resize-none rounded-md border border-[#2a3750] bg-[#131a26] px-2.5 py-1.5 text-sm leading-relaxed text-[#f3f6fb] focus:border-blue-500 focus:outline-none"
                />
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
