export type MakeoverPresetId =
  | "modern_pop"
  | "lofi_chill"
  | "acoustic_strip"
  | "club_electronic";

export type MakeoverStemKey = "vocals" | "drums" | "bass" | "instruments";

export type MakeoverStatus =
  | "idle"
  | "uploading"
  | "analyzing"
  | "rendering"
  | "ready"
  | "error";

export interface MakeoverDspProfile {
  /** Low-shelf boost/cut in dB */
  lowGainDb: number;
  lowFreqHz: number;
  /** Mid peaking filter boost/cut in dB */
  midGainDb: number;
  midFreqHz: number;
  midQ: number;
  /** High-shelf boost/cut in dB */
  highGainDb: number;
  highFreqHz: number;
  /** Low-pass cutoff frequency in Hz (20000 = open) */
  lowpassFreqHz: number;
  /** Low-pass filter Q resonance (~0.5–3.5) */
  lowpassQ: number;
  /** Dynamics compressor settings */
  compThresholdDb: number;
  compRatio: number;
  /** Makeup gain multiplier (linear, ~0.85–1.25) */
  makeupGain: number;
}

export interface MakeoverPreset {
  id: MakeoverPresetId;
  name: string;
  labelHe: string;
  taglineHe: string;
  accentClass: string;
  badgeClass: string;
  defaultMixBalance: number;
  defaultMelodyVariation: number;
  targetLufs: string;
  dsp: MakeoverDspProfile;
  sampleSummaryHe: string;
  sampleMixTipsHe: string[];
  sampleMelodyTipsHe: string[];
}

export interface MakeoverStemSlot {
  key: MakeoverStemKey;
  labelHe: string;
  file: File | null;
  objectUrl: string | null;
}

export interface MakeoverSourceTrack {
  kind: "upload" | "library";
  id?: string;
  title: string;
  audioUrl: string;
  file?: File | null;
  formatLabel?: string;
  fileSizeBytes?: number;
}

export interface MakeoverSettings {
  presetId: MakeoverPresetId;
  mixBalance: number;
  melodyVariation: number;
  notes: string;
}

export interface MakeoverMelodyIdea {
  category: string;
  title: string;
  description: string;
  musicalCue?: string;
}

export interface MakeoverFrequencyBalance {
  low: string;
  mid: string;
  high: string;
}

export interface MakeoverAnalysis {
  detectedBpm: number;
  detectedKey: string;
  targetLoudnessLufs: string;
  frequencyBalance: MakeoverFrequencyBalance;
  strengths: string[];
  weaknesses: string[];
  mixCritique: string;
  summary: string;
  mixSuggestions: string[];
  melodyIdeas: MakeoverMelodyIdea[];
}

export interface MakeoverResult {
  jobId: string;
  isMock: boolean;
  dspSource: "ai" | "preset";
  processedAudioUrl: string | null;
  dspProfile: MakeoverDspProfile;
  analysis: MakeoverAnalysis;
  generatedAt: string;
  message?: string;
}

export const STEM_SLOT_LABELS: { key: MakeoverStemKey; labelHe: string }[] = [
  { key: "vocals", labelHe: "🎤 שירה (Vocals)" },
  { key: "drums", labelHe: "🥁 תופים (Drums)" },
  { key: "bass", labelHe: "🎸 בס (Bass)" },
  { key: "instruments", labelHe: "🎹 כלים (Instruments)" },
];

export const MAKEOVER_PRESETS: MakeoverPreset[] = [
  {
    id: "modern_pop",
    name: "Modern Pop Polish",
    labelHe: "פופ מודרני מלוטש",
    taglineHe: "בהירות רדיופונית, נוכחות שירה ודינמיקה חדה",
    accentClass: "text-emerald-300",
    badgeClass: "bg-emerald-500/15 border-emerald-500/30 text-emerald-300",
    defaultMixBalance: 70,
    defaultMelodyVariation: 30,
    targetLufs: "-9.0 LUFS",
    dsp: {
      lowGainDb: 3.0,
      lowFreqHz: 110,
      midGainDb: 2.5,
      midFreqHz: 2800,
      midQ: 1.1,
      highGainDb: 4.5,
      highFreqHz: 9500,
      lowpassFreqHz: 20000,
      lowpassQ: 0.7,
      compThresholdDb: -18,
      compRatio: 3.2,
      makeupGain: 1.12,
    },
    sampleSummaryHe:
      "המיקס קרוב לרמת מאסטר מסחרית. הדגשה קלה בתחום ה-2.8kHz וה-Air ב-10kHz תפתח את השירה ותיתן תחושה רחבה לסטריאו.",
    sampleMixTipsHe: [
      "פתיחת High-Shelf עדינה סביב 9.5kHz להברקת השירה והמצילות.",
      "קומפרסיה דבקית (Glue) ביחס 3:1 להידוק ה-Kick מול הבס.",
      "צמצום תהודת בוץ סביב 250–350Hz לפני פזמון שני.",
    ],
    sampleMelodyTipsHe: [
      "הוספת הרמוניית שירה עליונה בטרצה בתיבה האחרונה של הפזמון.",
      "השמטת תופים לחצי תיבה לפני כניסת ההוק להגברת הפאנץ׳.",
    ],
  },
  {
    id: "lofi_chill",
    name: "Lo-Fi Chill",
    labelHe: "לו-פיי צ׳יל",
    taglineHe: "חמימות אנלוגית, פילטר רך ואווירת ויניל מרגיעה",
    accentClass: "text-amber-300",
    badgeClass: "bg-amber-500/15 border-amber-500/30 text-amber-300",
    defaultMixBalance: 55,
    defaultMelodyVariation: 45,
    targetLufs: "-13.5 LUFS",
    dsp: {
      lowGainDb: 4.0,
      lowFreqHz: 140,
      midGainDb: -2.0,
      midFreqHz: 3200,
      midQ: 1.0,
      highGainDb: -3.5,
      highFreqHz: 7000,
      lowpassFreqHz: 4200,
      lowpassQ: 1.15,
      compThresholdDb: -20,
      compRatio: 2.2,
      makeupGain: 1.08,
    },
    sampleSummaryHe:
      "עיגול התדרים הגבוהים והעמקת הבס יוצרים חום אינטימי שמתאים במיוחד לפלייליסטים של ערב, לימודים וקפה.",
    sampleMixTipsHe: [
      "פילטר Low-Pass רך סביב 4.2kHz להפחתת חריפות והדמיית טייפ.",
      "הוספת רוויה הרמונית קלה (Tape Saturation) על ערוץ התופים והפאדים.",
      "הורדת קצב הדחיסה לשמירה על דינמיקה נשמתית ורגועה.",
    ],
    sampleMelodyTipsHe: [
      "פישוט מהלך המלודיה לנגינה רכה על פסנתר חשמלי (Rhodes).",
      "החלפת אקורדים בסיסיים ב-maj7 ו-m9 להעשרת האווירה.",
    ],
  },
  {
    id: "acoustic_strip",
    name: "Acoustic Strip",
    labelHe: "אקוסטי נקי",
    taglineHe: "אינטימיות שקופה, שירה קדמית ונשימה טבעית",
    accentClass: "text-sky-300",
    badgeClass: "bg-sky-500/15 border-sky-500/30 text-sky-300",
    defaultMixBalance: 40,
    defaultMelodyVariation: 25,
    targetLufs: "-14.0 LUFS",
    dsp: {
      lowGainDb: -2.0,
      lowFreqHz: 90,
      midGainDb: 3.5,
      midFreqHz: 1600,
      midQ: 0.9,
      highGainDb: 2.0,
      highFreqHz: 8000,
      lowpassFreqHz: 18500,
      lowpassQ: 0.65,
      compThresholdDb: -22,
      compRatio: 1.8,
      makeupGain: 1.04,
    },
    sampleSummaryHe:
      "ניקוי תחום הסאב והדגשת ליבת הקול ב-1.6kHz מבליטים את הרגש, המילים והטקסטורה של הכלים האקוסטיים.",
    sampleMixTipsHe: [
      "חיתוך סאב נמוך מתחת ל-90Hz לניקיון ובהירות מרבית.",
      "הדגשת מיד-חם סביב 1.6kHz להבאת השירה קרוב למאזין.",
      "שמירה על ריוורב חדר קצר וטבעי בלי להציף את המיקס.",
    ],
    sampleMelodyTipsHe: [
      "בניית פתיחה עם פריטת גיטרה או פסנתר סולו ב-8 התיבות הראשונות.",
      "מעבר מלודי אינטימי לקו פזמון מאופק לקראת סיום השיר.",
    ],
  },
  {
    id: "club_electronic",
    name: "Club / Electronic",
    labelHe: "קלאב / אלקטרוני",
    taglineHe: "בס פועם, גבוהים מבריקים ואנרגיית רחבה גבוהה",
    accentClass: "text-purple-300",
    badgeClass: "bg-purple-500/15 border-purple-500/30 text-purple-300",
    defaultMixBalance: 85,
    defaultMelodyVariation: 65,
    targetLufs: "-7.5 LUFS",
    dsp: {
      lowGainDb: 6.0,
      lowFreqHz: 85,
      midGainDb: -2.0,
      midFreqHz: 900,
      midQ: 1.1,
      highGainDb: 5.0,
      highFreqHz: 10000,
      lowpassFreqHz: 20000,
      lowpassQ: 0.8,
      compThresholdDb: -16,
      compRatio: 4.5,
      makeupGain: 1.18,
    },
    sampleSummaryHe:
      "הגברת הסאב-בס והגבוהים יחד עם גלו-קומפרסיה אגרסיבית יותר בונים אימפקט רחבה עם מיקוד בריקוד ובדרופ.",
    sampleMixTipsHe: [
      "בוסט סאב סביב 85Hz עם Sidechain צפוף מה-Kick לבס.",
      "ניקוי תחום 900Hz למניעת עומס ולאפשר לסינתים לזהור.",
      "פתיחת פילטר High-Shelf רחב ב-10kHz לאנרגיית היי-האט וליד.",
    ],
    sampleMelodyTipsHe: [
      "בניית Hook סינתי חזרתי שמדגיש את קו הפזמון בדרופ.",
      "הוספת Riser ופילטר נפתח ב-4 התיבות שלפני הפזמון.",
    ],
  },
];

export const FLAT_DSP_PROFILE: MakeoverDspProfile = {
  lowGainDb: 0,
  lowFreqHz: 110,
  midGainDb: 0,
  midFreqHz: 1800,
  midQ: 1.0,
  highGainDb: 0,
  highFreqHz: 8500,
  lowpassFreqHz: 20000,
  lowpassQ: 0.7,
  compThresholdDb: 0,
  compRatio: 1,
  makeupGain: 1.0,
};

export function getMakeoverPreset(id: MakeoverPresetId): MakeoverPreset {
  return (
    MAKEOVER_PRESETS.find((p) => p.id === id) ?? MAKEOVER_PRESETS[0]
  );
}

/**
 * Scales a preset DSP profile between flat bypass (mixBalance = 0)
 * and full effect intensity (mixBalance = 100).
 */
export function scaleDspProfile(
  target: MakeoverDspProfile,
  mixBalance: number,
): MakeoverDspProfile {
  const factor = Math.max(0, Math.min(1, mixBalance / 100));
  // Exponential interpolation for low-pass frequency sounds far more natural
  const logFlat = Math.log(20000);
  const logTarget = Math.log(Math.max(400, target.lowpassFreqHz));
  const lowpassFreqHz = Math.exp(logFlat + (logTarget - logFlat) * factor);

  return {
    lowGainDb: target.lowGainDb * factor,
    lowFreqHz: target.lowFreqHz,
    midGainDb: target.midGainDb * factor,
    midFreqHz: target.midFreqHz,
    midQ: target.midQ,
    highGainDb: target.highGainDb * factor,
    highFreqHz: target.highFreqHz,
    lowpassFreqHz,
    lowpassQ: 0.7 + (target.lowpassQ - 0.7) * factor,
    compThresholdDb: target.compThresholdDb * factor,
    compRatio: 1 + (target.compRatio - 1) * factor,
    makeupGain: 1 + (target.makeupGain - 1) * factor,
  };
}
