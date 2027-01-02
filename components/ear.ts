import { heardTones, toneAt, tones } from '@/lib/checkup';

export const wait = (ms: number) => new Promise<null>((r) => setTimeout(() => r(null), ms));

/** 마이크를 연다. 앱 안의 브라우저는 답 없이 멈추기도 해서 20초만 기다리고, 늦게 열린 마이크는 바로 끈다. */
export async function openMic(): Promise<{ stream: MediaStream | null; denied: boolean }> {
  try {
    const opening = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const stream = await Promise.race([opening, wait(20000)]);
    if (!stream) void opening.then((s) => s.getTracks().forEach((t) => t.stop()), () => {});
    return { stream, denied: false };
  } catch (e) { return { stream: null, denied: (e as Error).name === 'NotAllowedError' }; }
}

/** 높이별 크기를 읽는 귀. stream이 없으면 늘 조용하다. */
export function earOf(ctx: AudioContext, stream: MediaStream | null) {
  const ear = ctx.createAnalyser();
  ear.fftSize = 4096; ear.smoothingTimeConstant = 0;
  if (stream) ctx.createMediaStreamSource(stream).connect(ear);
  return ear;
}

/** 세 소리를 내고 스스로 듣는다. 둘 이상 들으면 true */
export async function hearSelf(ctx: AudioContext, ear: AnalyserNode, deaf: boolean, gone: () => boolean, onLevel: (v: number[]) => void, onTone: (k: number) => void) {
  const buf = new Float32Array(ear.frequencyBinCount);
  const at = (hz: number) => {
    ear.getFloatFrequencyData(buf);
    return toneAt(buf, Math.round((hz * ear.fftSize) / ctx.sampleRate));
  };
  const quiet = tones.map(() => -120);
  for (let i = 0; i < 10; i++) { await wait(50); tones.forEach((hz, k) => { quiet[k] = Math.max(quiet[k], at(hz).level); }); }
  const loud = tones.map(() => -120), times = tones.map(() => 0);
  // 소리가 늦게 나오는 폰도 있어, 어느 때든 세 소리를 모두 듣는다.
  const listen = async (turns: number) => {
    for (let i = 0; i < turns && !gone(); i++) {
      await wait(50);
      // 잠깐 튄 소리는 세지 않는다.
      tones.forEach((hz, n) => { const now = at(hz); if (now.alone && ++times[n] > 2) loud[n] = Math.max(loud[n], now.level); });
      if (!gone()) onLevel(loud.map((v, n) => Math.max(0, Math.min(1, (v - quiet[n]) / 40))));
    }
  };
  for (const [k, hz] of tones.entries()) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0, ctx.currentTime); gain.gain.linearRampToValueAtTime(.8, ctx.currentTime + .03);
    gain.gain.setValueAtTime(.8, ctx.currentTime + .55); gain.gain.linearRampToValueAtTime(0, ctx.currentTime + .6);
    osc.connect(gain).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + .62); onTone(k);
    await listen(17);
    if (gone()) return false;
  }
  onTone(-1);
  if (!deaf && !heardTones(quiet, loud)) await listen(12);
  return heardTones(quiet, loud);
}
