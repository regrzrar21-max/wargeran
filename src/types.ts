export type InputMode = "upload" | "youtube";

export type DialectOption =
  | "کوردیی ناوەندی (سۆرانی)"
  | "کوردیی باکووری (بادینی)";

export interface SubtitleCue {
  id: string;
  start: number;
  end: number;
  text: string;
}

export interface SubtitleStyle {
  dialect: DialectOption;
  fontFamily: string;
  fontSize: number;
  textColor: string;
  bgColor: string;
  bgAlpha: number;
  radius: number;
  bottomPct: number;
  bold: boolean;
  shadow: boolean;
}

export const DIALECT_OPTIONS: DialectOption[] = [
  "کوردیی ناوەندی (سۆرانی)",
  "کوردیی باکووری (بادینی)",
];

export const FONT_OPTIONS: { label: string; value: string }[] = [
  { label: "Vazirmatn (ڤەزیرمەتن)", value: "'Vazirmatn', sans-serif" },
  { label: "Noto Sans Arabic", value: "'Noto Sans Arabic', sans-serif" },
  { label: "Cairo (قاهیرە)", value: "'Cairo', sans-serif" },
  { label: "Amiri (ئەمیری)", value: "'Amiri', serif" },
  { label: "Readex Pro", value: "'Readex Pro', sans-serif" },
  { label: "Tajawal (تەجەوول)", value: "'Tajawal', sans-serif" },
  { label: "IBM Plex Sans Arabic", value: "'IBM Plex Sans Arabic', sans-serif" },
];

export interface StylePreset {
  id: string;
  label: string;
  patch: Partial<SubtitleStyle>;
}

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: "classic",
    label: "کلاسیکی ڕەش",
    patch: {
      textColor: "#ffffff",
      bgColor: "#000000",
      bgAlpha: 0.78,
      radius: 10,
      bold: true,
      shadow: true,
    },
  },
  {
    id: "cinema",
    label: "سینەمایی زەرد",
    patch: {
      textColor: "#fde047",
      bgColor: "#000000",
      bgAlpha: 0.65,
      radius: 6,
      bold: true,
      shadow: true,
    },
  },
  {
    id: "light",
    label: "کاغەزی سپی",
    patch: {
      textColor: "#0f172a",
      bgColor: "#f8fafc",
      bgAlpha: 0.92,
      radius: 12,
      bold: true,
      shadow: false,
    },
  },
  {
    id: "clean",
    label: "سادە بێ باکگراوند",
    patch: {
      textColor: "#ffffff",
      bgColor: "#000000",
      bgAlpha: 0,
      radius: 0,
      bold: true,
      shadow: true,
    },
  },
];

export const DEFAULT_STYLE: SubtitleStyle = {
  dialect: "کوردیی ناوەندی (سۆرانی)",
  fontFamily: "'Vazirmatn', sans-serif",
  fontSize: 24,
  textColor: "#ffffff",
  bgColor: "#000000",
  bgAlpha: 0.78,
  radius: 10,
  bottomPct: 10,
  bold: true,
  shadow: true,
};

export const DEMO_CUES: SubtitleCue[] = [
  {
    id: "demo-1",
    start: 0,
    end: 4,
    text: "بەخێربێیت بۆ ستۆدیۆی وەرگێڕانی خۆکاری کوردی",
  },
  {
    id: "demo-2",
    start: 4,
    end: 8,
    text: "دەتوانیت فۆنت، قەبارە و باکگراوندی نووسین بە شێوەی ڕاستەوخۆ بگۆڕیت",
  },
  {
    id: "demo-3",
    start: 8,
    end: 12,
    text: "لە کاتی لێدانی ڤیدیۆدا ژێرنووسەکان بەپێی کات دەردەکەون و دەتوانیت دایانبگریت",
  },
];
