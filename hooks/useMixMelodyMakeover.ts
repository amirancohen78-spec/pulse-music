"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  MAKEOVER_PRESETS,
  STEM_SLOT_LABELS,
  getMakeoverPreset,
  type MakeoverDspProfile,
  type MakeoverPresetId,
  type MakeoverResult,
  type MakeoverSourceTrack,
  type MakeoverStatus,
  type MakeoverStemKey,
  type MakeoverStemSlot,
} from "@/lib/makeoverPresets";
import {
  analyzeTrackForMakeover,
  processMakeoverAudio,
} from "@/lib/makeoverService";
import {
  buildMakeoverWavFilename,
  decodeSourceToAudioBuffer,
  renderMakeoverWavBlob,
  triggerBlobDownload,
  type WavBitDepth,
} from "@/lib/makeoverWavExport";

function createInitialStems(): MakeoverStemSlot[] {
  return STEM_SLOT_LABELS.map(({ key, labelHe }) => ({
    key,
    labelHe,
    file: null,
    objectUrl: null,
  }));
}

function getFormatLabel(fileName: string): string {
  const ext = fileName.split(".").pop()?.toUpperCase();
  return ext && ext.length <= 5 ? ext : "AUDIO";
}

function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, "");
}

export function useMixMelodyMakeover() {
  const defaultPreset = MAKEOVER_PRESETS[0];

  const [sourceTrack, setSourceTrack] = useState<MakeoverSourceTrack | null>(
    null,
  );
  const [stems, setStems] = useState<MakeoverStemSlot[]>(createInitialStems);
  const [presetId, setPresetId] = useState<MakeoverPresetId>(defaultPreset.id);
  const [mixBalance, setMixBalance] = useState<number>(
    defaultPreset.defaultMixBalance,
  );
  const [melodyVariation, setMelodyVariation] = useState<number>(
    defaultPreset.defaultMelodyVariation,
  );
  const [notes, setNotes] = useState<string>("");
  const [status, setStatus] = useState<MakeoverStatus>("idle");
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [result, setResult] = useState<MakeoverResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [bitDepth, setBitDepth] = useState<WavBitDepth>(16);

  const objectUrlsRef = useRef<Set<string>>(new Set());

  const revokeUrl = useCallback((url: string | null | undefined) => {
    if (!url || !url.startsWith("blob:")) return;
    if (objectUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      objectUrlsRef.current.delete(url);
    }
  }, []);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const selectFile = useCallback(
    (file: File | null) => {
      setError(null);
      setResult(null);
      setStatus("idle");
      setStatusMessage("");

      setSourceTrack((prev) => {
        if (prev?.kind === "upload") {
          revokeUrl(prev.audioUrl);
        }
        if (!file) return null;
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.add(url);
        return {
          kind: "upload",
          title: stripExtension(file.name),
          audioUrl: url,
          file,
          formatLabel: getFormatLabel(file.name),
          fileSizeBytes: file.size,
        };
      });
    },
    [revokeUrl],
  );

  const selectLibraryTrack = useCallback(
    (track: { id: string; title: string; audio_url: string } | null) => {
      setError(null);
      setResult(null);
      setStatus("idle");
      setStatusMessage("");

      setSourceTrack((prev) => {
        if (prev?.kind === "upload") {
          revokeUrl(prev.audioUrl);
        }
        if (!track) return null;
        return {
          kind: "library",
          id: track.id,
          title: track.title,
          audioUrl: track.audio_url,
          formatLabel: "ספרייה",
        };
      });
    },
    [revokeUrl],
  );

  const selectStem = useCallback(
    (key: MakeoverStemKey, file: File | null) => {
      setError(null);
      setStems((prev) =>
        prev.map((slot) => {
          if (slot.key !== key) return slot;
          if (slot.objectUrl) revokeUrl(slot.objectUrl);
          if (!file) {
            return { ...slot, file: null, objectUrl: null };
          }
          const url = URL.createObjectURL(file);
          objectUrlsRef.current.add(url);
          return { ...slot, file, objectUrl: url };
        }),
      );
    },
    [revokeUrl],
  );

  const applyPreset = useCallback((nextId: MakeoverPresetId) => {
    const preset = getMakeoverPreset(nextId);
    setPresetId(preset.id);
    setMixBalance(preset.defaultMixBalance);
    setMelodyVariation(preset.defaultMelodyVariation);
    setError(null);
  }, []);

  const runMakeover = useCallback(async () => {
    if (!sourceTrack) {
      setError("יש להעלות קובץ אודיו או לבחור שיר מהספרייה לפני העיבוד.");
      return false;
    }

    setError(null);
    setStatus("analyzing");
    setStatusMessage(
      "שלב 1/2: מאזין לאודיו עם Gemini 3.5 Flash-Lite לזיהוי סולם, BPM ואיזון תדרים...",
    );

    try {
      const settings = { presetId, mixBalance, melodyVariation, notes };
      const analyzeRes = await analyzeTrackForMakeover({
        source: sourceTrack,
        settings,
        stems,
      });

      setStatus("rendering");
      setStatusMessage(
        "שלב 2/2: מייצר פרופיל EQ/DSP מותאם אישית ו-3 רעיונות מלודיים...",
      );

      const processRes = await processMakeoverAudio({
        source: sourceTrack,
        settings,
        stems,
        analysis: analyzeRes.analysis,
      });

      setResult({
        jobId: processRes.jobId,
        isMock: analyzeRes.isMock || processRes.isMock,
        dspSource: processRes.dspSource || "ai",
        processedAudioUrl: processRes.processedAudioUrl ?? null,
        dspProfile: processRes.dspProfile,
        analysis: {
          ...analyzeRes.analysis,
          targetLoudnessLufs:
            processRes.targetLoudnessLufs ||
            analyzeRes.analysis.targetLoudnessLufs,
          summary: processRes.summary,
          mixSuggestions: processRes.mixSuggestions,
          melodyIdeas: processRes.melodyIdeas,
        },
        generatedAt: processRes.generatedAt,
        message:
          processRes.message ||
          "הניתוח והעיבוד הושלמו — פרופיל ה-AI מופעל חי על ערוץ B!",
      });
      setStatus("ready");
      setStatusMessage(
        processRes.message ||
          "הניתוח והעיבוד הושלמו — פרמטרי המיקס של ה-AI הוחלו על ערוץ B!",
      );
      return true;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "אירעה שגיאה בעיבוד השיר";
      setError(message);
      setStatus("error");
      setStatusMessage("");
      return false;
    }
  }, [melodyVariation, mixBalance, notes, presetId, sourceTrack, stems]);

  const exportWav = useCallback(
    async (
      dspProfile: MakeoverDspProfile,
      cachedBuffer?: AudioBuffer | null,
      overrideBitDepth?: WavBitDepth,
    ): Promise<boolean> => {
      if (!sourceTrack) {
        setError("יש להעלות קובץ אודיו או לבחור שיר מהספרייה לפני הייצוא.");
        return false;
      }

      const targetBitDepth = overrideBitDepth ?? bitDepth;
      setError(null);
      setIsExporting(true);
      setStatusMessage(
        `מרנדר קובץ WAV באיכות ${targetBitDepth}-bit PCM בדפדפן...`,
      );

      try {
        const buffer =
          cachedBuffer ?? (await decodeSourceToAudioBuffer(sourceTrack));
        const wavBlob = await renderMakeoverWavBlob({
          sourceBuffer: buffer,
          dspProfile,
          bitDepth: targetBitDepth,
        });
        const filename = buildMakeoverWavFilename(sourceTrack, targetBitDepth);
        triggerBlobDownload(wavBlob, filename);
        setStatusMessage(`הקובץ "${filename}" (${targetBitDepth}-bit) יוצא והורד בהצלחה!`);
        return true;
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "שגיאה בייצוא קובץ WAV.";
        setError(message);
        setStatusMessage("");
        return false;
      } finally {
        setIsExporting(false);
      }
    },
    [bitDepth, sourceTrack],
  );

  const reset = useCallback(() => {
    setSourceTrack((prev) => {
      if (prev?.kind === "upload") revokeUrl(prev.audioUrl);
      return null;
    });
    setStems((prev) => {
      prev.forEach((slot) => {
        if (slot.objectUrl) revokeUrl(slot.objectUrl);
      });
      return createInitialStems();
    });
    setResult(null);
    setError(null);
    setStatus("idle");
    setStatusMessage("");
  }, [revokeUrl]);

  return {
    sourceTrack,
    stems,
    presetId,
    mixBalance,
    melodyVariation,
    notes,
    status,
    statusMessage,
    result,
    error,
    isExporting,
    bitDepth,
    setBitDepth,
    setMixBalance,
    setMelodyVariation,
    setNotes,
    selectFile,
    selectLibraryTrack,
    selectStem,
    applyPreset,
    runMakeover,
    exportWav,
    reset,
  };
}
