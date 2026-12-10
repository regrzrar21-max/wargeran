import { Languages, Loader2, Minus, Plus, RotateCcw } from "lucide-react";
import {
  DEFAULT_STYLE,
  DIALECT_OPTIONS,
  FONT_OPTIONS,
  STYLE_PRESETS,
  type DialectOption,
  type SubtitleStyle,
} from "../types";

interface StyleControlsProps {
  style: SubtitleStyle;
  onChange: (next: SubtitleStyle) => void;
  onAdaptDialect: () => void;
  isAdapting: boolean;
  hasCues: boolean;
}

export function StyleControls({
  style,
  onChange,
  onAdaptDialect,
  isAdapting,
  hasCues,
}: StyleControlsProps) {
  const update = (patch: Partial<SubtitleStyle>) => {
    onChange({ ...style, ...patch });
  };

  return (
    <section
      id="style-controls"
      className="rounded-xl border border-[#222d42] bg-[#131a26] p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#222d42] pb-3">
        <div>
          <h2 className="text-base font-bold text-[#f3f6fb]">
            دیزاین و ستایلی ژێرنووسی کوردی
          </h2>
          <p className="mt-0.5 text-xs text-[#9fb0cb]">
            هەر گۆڕانکارییەک ڕاستەوخۆ لەسەر پەخشکەرەکە و لە داگرتنی ڤیدیۆدا دەردەکەوێت
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_STYLE, dialect: style.dialect })}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2a3750] px-3 py-1.5 text-xs font-semibold text-[#9fb0cb] transition-colors hover:border-[#3b4c6b] hover:text-[#f3f6fb]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>گەڕاندنەوەی شێواز</span>
        </button>
      </div>

      {/* Style presets */}
      <div className="mb-4">
        <span className="mb-2 block text-xs font-medium text-[#9fb0cb]">
          شێوازی ئامادەکراو
        </span>
        <div className="flex flex-wrap gap-2">
          {STYLE_PRESETS.map((preset) => {
            const isActive =
              style.textColor === preset.patch.textColor &&
              style.bgColor === preset.patch.bgColor &&
              Math.abs(style.bgAlpha - (preset.patch.bgAlpha ?? 0)) < 0.05;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => update(preset.patch)}
                className={`shrink-0 cursor-pointer whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "border-blue-500 bg-blue-600/20 text-blue-300"
                    : "border-[#2a3750] bg-[#1a2334] text-[#cbd5e1] hover:border-[#3b4c6b]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label
            htmlFor="dialectSelect"
            className="mb-1.5 block text-xs font-medium text-[#9fb0cb]"
          >
            شێوەزار
          </label>
          <div className="flex gap-1.5">
            <select
              id="dialectSelect"
              value={style.dialect}
              onChange={(e) =>
                update({ dialect: e.target.value as DialectOption })
              }
              className="w-full rounded-lg border border-[#2a3750] bg-[#1a2334] px-3 py-2 text-sm text-[#f3f6fb] focus:border-blue-500 focus:outline-none"
            >
              {DIALECT_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onAdaptDialect}
              disabled={!hasCues || isAdapting}
              title="گۆڕینی ژێرنووسەکان بۆ شێوەزاری هەڵبژێردراو"
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[#2a3750] bg-[#1a2334] px-2.5 py-2 text-xs font-semibold text-blue-300 transition-colors hover:border-blue-500 hover:bg-blue-600/15 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isAdapting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Languages className="h-4 w-4" />
              )}
              <span>گۆڕین</span>
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="fontFamilySelect"
            className="mb-1.5 block text-xs font-medium text-[#9fb0cb]"
          >
            فۆنتی کوردی
          </label>
          <select
            id="fontFamilySelect"
            value={style.fontFamily}
            onChange={(e) => update({ fontFamily: e.target.value })}
            className="w-full rounded-lg border border-[#2a3750] bg-[#1a2334] px-3 py-2 text-sm text-[#f3f6fb] focus:border-blue-500 focus:outline-none"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="fontSizeRange"
            className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#9fb0cb]"
          >
            <span>قەبارەی فۆنت</span>
            <span className="font-mono tabular-nums text-[#f3f6fb]">
              {style.fontSize}px
            </span>
          </label>
          <div className="flex items-center gap-2 rounded-lg border border-[#2a3750] bg-[#1a2334] px-2 py-1.5">
            <button
              type="button"
              aria-label="بچووککردنەوەی فۆنت"
              onClick={() =>
                update({ fontSize: Math.max(14, style.fontSize - 2) })
              }
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md bg-[#222d42] text-[#f3f6fb] hover:bg-[#2d3b55]"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              id="fontSizeRange"
              type="range"
              min={14}
              max={54}
              value={style.fontSize}
              onChange={(e) => update({ fontSize: Number(e.target.value) })}
              className="w-full accent-blue-500"
            />
            <button
              type="button"
              aria-label="گەورەکردنی فۆنت"
              onClick={() =>
                update({ fontSize: Math.min(54, style.fontSize + 2) })
              }
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md bg-[#222d42] text-[#f3f6fb] hover:bg-[#2d3b55]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="textColorInput"
            className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#9fb0cb]"
          >
            <span>ڕەنگی نووسین</span>
            <span className="font-mono text-[11px] uppercase text-[#9fb0cb]">
              {style.textColor}
            </span>
          </label>
          <input
            id="textColorInput"
            type="color"
            value={style.textColor}
            onChange={(e) => update({ textColor: e.target.value })}
            className="h-10 w-full cursor-pointer rounded-lg border border-[#2a3750] bg-[#1a2334] p-1"
          />
        </div>

        <div>
          <label
            htmlFor="bgColorInput"
            className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#9fb0cb]"
          >
            <span>ڕەنگی باکگراوند</span>
            <span className="font-mono text-[11px] uppercase text-[#9fb0cb]">
              {style.bgColor}
            </span>
          </label>
          <input
            id="bgColorInput"
            type="color"
            value={style.bgColor}
            onChange={(e) => update({ bgColor: e.target.value })}
            className="h-10 w-full cursor-pointer rounded-lg border border-[#2a3750] bg-[#1a2334] p-1"
          />
        </div>

        <div>
          <label
            htmlFor="bgAlphaRange"
            className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#9fb0cb]"
          >
            <span>تۆخی باکگراوند</span>
            <span className="font-mono tabular-nums text-[#f3f6fb]">
              {Math.round(style.bgAlpha * 100)}%
            </span>
          </label>
          <div className="flex h-10 items-center rounded-lg border border-[#2a3750] bg-[#1a2334] px-3">
            <input
              id="bgAlphaRange"
              type="range"
              min={0}
              max={100}
              value={Math.round(style.bgAlpha * 100)}
              onChange={(e) =>
                update({ bgAlpha: Number(e.target.value) / 100 })
              }
              className="w-full accent-blue-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="radiusRange"
            className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#9fb0cb]"
          >
            <span>خڕیی گۆشە</span>
            <span className="font-mono tabular-nums text-[#f3f6fb]">
              {style.radius}px
            </span>
          </label>
          <div className="flex h-10 items-center rounded-lg border border-[#2a3750] bg-[#1a2334] px-3">
            <input
              id="radiusRange"
              type="range"
              min={0}
              max={30}
              value={style.radius}
              onChange={(e) => update({ radius: Number(e.target.value) })}
              className="w-full accent-blue-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="bottomRange"
            className="mb-1.5 flex items-center justify-between text-xs font-medium text-[#9fb0cb]"
          >
            <span>شوێن لە خوارەوە</span>
            <span className="font-mono tabular-nums text-[#f3f6fb]">
              {style.bottomPct}%
            </span>
          </label>
          <div className="flex h-10 items-center rounded-lg border border-[#2a3750] bg-[#1a2334] px-3">
            <input
              id="bottomRange"
              type="range"
              min={4}
              max={75}
              value={style.bottomPct}
              onChange={(e) => update({ bottomPct: Number(e.target.value) })}
              className="w-full accent-blue-500"
            />
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-[#9fb0cb]">
            بژاردەی نووسین
          </span>
          <div className="flex h-10 items-center gap-2">
            <button
              type="button"
              onClick={() => update({ bold: !style.bold })}
              className={`flex-1 cursor-pointer whitespace-nowrap rounded-lg border py-2 text-xs font-bold transition-colors ${
                style.bold
                  ? "border-blue-500 bg-blue-600/20 text-blue-300"
                  : "border-[#2a3750] bg-[#1a2334] text-[#9fb0cb]"
              }`}
            >
              تۆخ (Bold)
            </button>
            <button
              type="button"
              onClick={() => update({ shadow: !style.shadow })}
              className={`flex-1 cursor-pointer whitespace-nowrap rounded-lg border py-2 text-xs font-semibold transition-colors ${
                style.shadow
                  ? "border-blue-500 bg-blue-600/20 text-blue-300"
                  : "border-[#2a3750] bg-[#1a2334] text-[#9fb0cb]"
              }`}
            >
              سێبەر
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
