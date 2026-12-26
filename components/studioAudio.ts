export async function toggleTrackOffline(url: string): Promise<boolean> {
  if (typeof window === "undefined" || !("caches" in window)) return false;
  const cache = await caches.open("pulse-offline-v1");
  const existing = await cache.match(url);
  if (existing) {
    await cache.delete(url);
    return false;
  }
  await cache.add(url);
  return true;
}

export async function isTrackOffline(url: string): Promise<boolean> {
  if (typeof window === "undefined" || !("caches" in window)) return false;
  const cache = await caches.open("pulse-offline-v1");
  return Boolean(await cache.match(url));
}

export async function createPlaybackWavUrl(audioUrl: string): Promise<string> {
  try {
    const res = await fetch(audioUrl);
    const audioCtx = new AudioContext();
    const buf = await audioCtx.decodeAudioData(await res.arrayBuffer());
    const off = new OfflineAudioContext(
      buf.numberOfChannels,
      buf.length,
      buf.sampleRate,
    );
    const src = off.createBufferSource();
    src.buffer = buf;

    const notch = off.createBiquadFilter();
    notch.type = "notch";
    notch.frequency.value = 1600;
    notch.Q.value = 1.0;

    src.connect(notch);
    notch.connect(off.destination);
    src.start();

    const rendered = await off.startRendering();
    const n = rendered.numberOfChannels;
    const len = rendered.length * n * 2 + 44;
    const out = new ArrayBuffer(len);
    const v = new DataView(out);
    let p = 0;
    const u16 = (d: number) => {
      v.setUint16(p, d, true);
      p += 2;
    };
    const u32 = (d: number) => {
      v.setUint32(p, d, true);
      p += 4;
    };

    u32(0x46464952);
    u32(len - 8);
    u32(0x45564157);
    u32(0x20746d66);
    u32(16);
    u16(1);
    u16(n);
    u32(rendered.sampleRate);
    u32(rendered.sampleRate * 2 * n);
    u16(n * 2);
    u16(16);
    u32(0x61746164);
    u32(len - p - 4);

    const ch = Array.from({ length: n }, (_, i) => rendered.getChannelData(i));
    for (let offIdx = 0; offIdx < rendered.length; offIdx++) {
      for (let i = 0; i < n; i++) {
        const s = Math.max(-1, Math.min(1, ch[i][offIdx]));
        v.setInt16(p, (s < 0 ? s * 32768 : s * 32767) | 0, true);
        p += 2;
      }
    }
    return URL.createObjectURL(new Blob([out], { type: "audio/wav" }));
  } catch {
    return audioUrl;
  }
}
