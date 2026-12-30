export type SketchInstrument = "piano" | "synth" | "pad";

const CHORD_SEMITONES: Record<string, number[]> = {
  C: Array.of(48, 52, 55),
  Cm: Array.of(48, 51, 55),
  D: Array.of(50, 54, 57),
  Dm: Array.of(50, 53, 57),
  E: Array.of(52, 56, 59),
  Em: Array.of(52, 55, 59),
  F: Array.of(53, 57, 60),
  Fm: Array.of(53, 56, 60),
  G: Array.of(55, 59, 62),
  Gm: Array.of(55, 58, 62),
  A: Array.of(57, 61, 64),
  Am: Array.of(57, 60, 64),
  B: Array.of(59, 63, 66),
  Bm: Array.of(59, 62, 66),
};

export function parseChordMidi(chordName: string): number[] {
  const clean = chordName.trim().replace(/7|maj|sus|add|9/gi, "");
  return CHORD_SEMITONES[clean] || Array.of(57, 60, 64);
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function scheduleStepOnContext(
  ctx: BaseAudioContext,
  startTime: number,
  chordNotes: number[],
  melodyNote: number,
  stepDuration: number,
  isDownbeat: boolean,
  instrument: SketchInstrument,
  transpose: number,
) {
  const oscType: OscillatorType =
    instrument === "synth"
      ? "sawtooth"
      : instrument === "pad"
        ? "sine"
        : "triangle";
  const chordGainLevel = instrument === "synth" ? 0.028 : 0.045;

  chordNotes.forEach((rawMidi) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = oscType;
    osc.frequency.setValueAtTime(midiToFreq(rawMidi + transpose), startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(chordGainLevel, startTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(
      0.0008,
      startTime + stepDuration * 0.95,
    );

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + stepDuration);
  });

  const leadOsc = ctx.createOscillator();
  const leadGain = ctx.createGain();
  leadOsc.type = "sine";
  leadOsc.frequency.setValueAtTime(
    midiToFreq(melodyNote + transpose),
    startTime,
  );

  leadGain.gain.setValueAtTime(0.001, startTime);
  leadGain.gain.exponentialRampToValueAtTime(0.09, startTime + 0.03);
  leadGain.gain.exponentialRampToValueAtTime(
    0.0008,
    startTime + stepDuration * 0.85,
  );

  leadOsc.connect(leadGain);
  leadGain.connect(ctx.destination);
  leadOsc.start(startTime);
  leadOsc.stop(startTime + stepDuration * 0.9);

  if (isDownbeat) {
    const kickOsc = ctx.createOscillator();
    const kickGain = ctx.createGain();
    kickOsc.type = "sine";
    kickOsc.frequency.setValueAtTime(125, startTime);
    kickOsc.frequency.exponentialRampToValueAtTime(42, startTime + 0.14);

    kickGain.gain.setValueAtTime(0.18, startTime);
    kickGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.16);

    kickOsc.connect(kickGain);
    kickGain.connect(ctx.destination);
    kickOsc.start(startTime);
    kickOsc.stop(startTime + 0.17);
  }
}

export async function renderSketchToWavBlob(params: {
  chords: string[];
  melody: number[];
  bpm: number;
  instrument: SketchInstrument;
  transpose: number;
  loops?: number;
}): Promise<Blob> {
  const sampleRate = 44100;
  const bpm = Math.min(150, Math.max(65, params.bpm || 96));
  const stepSec = 60 / bpm;
  const loops = params.loops || 2;
  const stepsPerLoop = Math.max(8, params.melody.length);
  const totalSteps = stepsPerLoop * loops;
  const totalDuration = totalSteps * stepSec + 0.5;

  const offlineCtx = new OfflineAudioContext(
    1,
    Math.ceil(sampleRate * totalDuration),
    sampleRate,
  );

  for (let i = 0; i < totalSteps; i++) {
    const chordIdx = Math.floor(i / 2) % params.chords.length;
    const chordMidi = parseChordMidi(params.chords[chordIdx]);
    const melodyMidi = params.melody[i % params.melody.length];
    scheduleStepOnContext(
      offlineCtx,
      i * stepSec,
      chordMidi,
      melodyMidi,
      stepSec,
      i % 2 === 0,
      params.instrument,
      params.transpose,
    );
  }

  const renderedBuffer = await offlineCtx.startRendering();
  const samples = renderedBuffer.getChannelData(0);
  const dataLength = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([buffer], { type: "audio/wav" });
}
