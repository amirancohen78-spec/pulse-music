import type { MakeoverDspProfile, MakeoverSourceTrack } from "./makeoverPresets";

export type WavBitDepth = 16 | 24;

export function encodeAudioBufferToWavBlob(
  buffer: AudioBuffer,
  bitDepth: WavBitDepth = 16,
): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = bitDepth === 24 ? 3 : 2;
  const dataByteLength = numFrames * numChannels * bytesPerSample;
  const totalByteLength = 44 + dataByteLength;

  const arrayBuffer = new ArrayBuffer(totalByteLength);
  const view = new DataView(arrayBuffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  // RIFF chunk descriptor
  writeAscii(0, "RIFF");
  view.setUint32(4, totalByteLength - 8, true);
  writeAscii(8, "WAVE");

  // fmt sub-chunk (PCM)
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // sub-chunk size (16 for PCM)
  view.setUint16(20, 1, true); // audio format (1 = linear PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true); // byte rate
  view.setUint16(32, numChannels * bytesPerSample, true); // block align
  view.setUint16(34, bitDepth, true); // bits per sample (16 or 24)

  // data sub-chunk
  writeAscii(36, "data");
  view.setUint32(40, dataByteLength, true);

  // Interleave channel samples and clamp to signed integer range
  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch));
  }

  let offset = 44;
  if (bitDepth === 24) {
    for (let i = 0; i < numFrames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const sample = Math.max(-1, Math.min(1, channels[ch][i]));
        const int24 = Math.round(sample < 0 ? sample * 0x800000 : sample * 0x7fffff);
        view.setUint8(offset, int24 & 0xff);
        view.setUint8(offset + 1, (int24 >> 8) & 0xff);
        view.setUint8(offset + 2, (int24 >> 16) & 0xff);
        offset += 3;
      }
    }
  } else {
    for (let i = 0; i < numFrames; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const sample = Math.max(-1, Math.min(1, channels[ch][i]));
        const int16 = Math.round(sample < 0 ? sample * 0x8000 : sample * 0x7fff);
        view.setInt16(offset, int16, true);
        offset += 2;
      }
    }
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}

export async function decodeSourceToAudioBuffer(
  source: MakeoverSourceTrack,
): Promise<AudioBuffer> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const ctx = new AudioCtx();

  try {
    let rawBytes: ArrayBuffer;
    if (source.kind === "upload" && source.file) {
      rawBytes = await source.file.arrayBuffer();
    } else {
      const res = await fetch(source.audioUrl, { mode: "cors" });
      if (!res.ok) {
        throw new Error("לא ניתן לטעון את קובץ האודיו לייצוא.");
      }
      rawBytes = await res.arrayBuffer();
    }
    return await ctx.decodeAudioData(rawBytes);
  } catch (err: unknown) {
    if (source.kind === "library") {
      throw new Error(
        "לא ניתן לייצא WAV מקישור מרוחק עקב מגבלת CORS — העלה את הקובץ מהמחשב כדי לייצא.",
      );
    }
    throw err instanceof Error
      ? err
      : new Error("שגיאה בפענוח קובץ האודיו לייצוא WAV.");
  } finally {
    void ctx.close().catch(() => {});
  }
}

export async function renderMakeoverWavBlob(params: {
  sourceBuffer: AudioBuffer;
  dspProfile: MakeoverDspProfile;
  bitDepth?: WavBitDepth;
}): Promise<Blob> {
  const { sourceBuffer, dspProfile, bitDepth = 16 } = params;

  const offlineCtx = new OfflineAudioContext(
    sourceBuffer.numberOfChannels,
    sourceBuffer.length,
    sourceBuffer.sampleRate,
  );

  const src = offlineCtx.createBufferSource();
  src.buffer = sourceBuffer;

  // Match the exact live Track B DSP chain in MixMelodyMakeoverStudio
  const low = offlineCtx.createBiquadFilter();
  low.type = "lowshelf";
  low.frequency.value = dspProfile.lowFreqHz;
  low.gain.value = dspProfile.lowGainDb;

  const mid = offlineCtx.createBiquadFilter();
  mid.type = "peaking";
  mid.frequency.value = dspProfile.midFreqHz;
  mid.Q.value = Math.max(0.5, Math.min(3.5, dspProfile.midQ));
  mid.gain.value = dspProfile.midGainDb;

  const high = offlineCtx.createBiquadFilter();
  high.type = "highshelf";
  high.frequency.value = dspProfile.highFreqHz;
  high.gain.value = dspProfile.highGainDb;

  const lowpass = offlineCtx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = Math.max(400, Math.min(20000, dspProfile.lowpassFreqHz));
  lowpass.Q.value = Math.max(0.5, Math.min(4, dspProfile.lowpassQ));

  const compressor = offlineCtx.createDynamicsCompressor();
  compressor.attack.value = 0.01;
  compressor.release.value = 0.16;
  compressor.knee.value = 18;
  compressor.threshold.value = dspProfile.compThresholdDb;
  compressor.ratio.value = Math.max(1, dspProfile.compRatio);

  const gain = offlineCtx.createGain();
  gain.gain.value = dspProfile.makeupGain;

  src.connect(low);
  low.connect(mid);
  mid.connect(high);
  high.connect(lowpass);
  lowpass.connect(compressor);
  compressor.connect(gain);
  gain.connect(offlineCtx.destination);

  src.start(0);

  const renderedBuffer = await offlineCtx.startRendering();
  return encodeAudioBufferToWavBlob(renderedBuffer, bitDepth);
}

export function buildMakeoverWavFilename(
  source: MakeoverSourceTrack,
  bitDepth: WavBitDepth = 16,
): string {
  const base =
    source.kind === "upload" && source.file?.name
      ? source.file.name.replace(/\.[^/.]+$/, "")
      : source.title;
  const sanitized = base.replace(/[\\/:*?"<>|]/g, "").trim() || "track";
  return `${sanitized}-makeover-${bitDepth}bit.wav`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  // Delay revoke so browsers finish initiating the download cleanly
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
