import {
  getMakeoverPreset,
  scaleDspProfile,
  type MakeoverDspProfile,
  type MakeoverFrequencyBalance,
  type MakeoverMelodyIdea,
  type MakeoverSettings,
  type MakeoverSourceTrack,
  type MakeoverStemSlot,
} from "./makeoverPresets";

export interface StageOneAnalysis {
  detectedBpm: number;
  detectedKey: string;
  targetLoudnessLufs: string;
  frequencyBalance: MakeoverFrequencyBalance;
  strengths: string[];
  weaknesses: string[];
  mixCritique: string;
}

export interface AnalyzeMakeoverResponse {
  isMock: boolean;
  analysis: StageOneAnalysis;
  message?: string;
}

export interface ProcessMakeoverResponse {
  isMock: boolean;
  jobId: string;
  status: "preview_ready" | "processing" | "completed";
  dspSource: "ai" | "preset";
  processedAudioUrl: string | null;
  dspProfile: MakeoverDspProfile;
  summary: string;
  targetLoudnessLufs: string;
  mixSuggestions: string[];
  melodyIdeas: MakeoverMelodyIdea[];
  generatedAt: string;
  message?: string;
}

async function parseErrorMessage(
  res: Response,
  fallback: string,
): Promise<string> {
  const errData = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  };
  if (errData.code === "MISSING_API_KEY") {
    return (
      errData.error ||
      "חסר מפתח GEMINI_API_KEY בהגדרות השרת (.env.local או Vercel)."
    );
  }
  return errData.error || fallback;
}

export async function analyzeTrackForMakeover(params: {
  source: MakeoverSourceTrack;
  settings: MakeoverSettings;
  stems: MakeoverStemSlot[];
}): Promise<AnalyzeMakeoverResponse> {
  const { source, settings, stems } = params;
  const hasStems = stems.some((s) => Boolean(s.file));

  let res: Response;

  if (source.kind === "upload" && source.file) {
    const formData = new FormData();
    formData.append("audio", source.file);
    formData.append("title", source.title);
    formData.append("notes", settings.notes);
    formData.append("hasStems", String(hasStems));

    res = await fetch("/api/makeover-analyze", {
      method: "POST",
      body: formData,
    });
  } else {
    res = await fetch("/api/makeover-analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: source.title,
        notes: settings.notes,
        audioUrl: source.audioUrl,
        hasStems,
      }),
    });
  }

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, "שגיאה בניתוח השיר"));
  }

  return (await res.json()) as AnalyzeMakeoverResponse;
}

export async function processMakeoverAudio(params: {
  source: MakeoverSourceTrack;
  settings: MakeoverSettings;
  stems: MakeoverStemSlot[];
  analysis: StageOneAnalysis;
}): Promise<ProcessMakeoverResponse> {
  const { source, settings, stems, analysis } = params;
  const hasStems = stems.some((s) => Boolean(s.file));

  const res = await fetch("/api/makeover-process", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: source.title,
      presetId: settings.presetId,
      mixBalance: settings.mixBalance,
      melodyVariation: settings.melodyVariation,
      notes: settings.notes,
      hasStems,
      analysis,
    }),
  });

  if (!res.ok) {
    throw new Error(
      await parseErrorMessage(res, "שגיאה בבניית פרופיל ה-Makeover"),
    );
  }

  const data = (await res.json()) as ProcessMakeoverResponse;
  if (!data.dspProfile) {
    const preset = getMakeoverPreset(settings.presetId);
    data.dspProfile = scaleDspProfile(preset.dsp, settings.mixBalance);
  }
  return data;
}
