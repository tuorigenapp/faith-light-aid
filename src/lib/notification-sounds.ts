/** Sonidos de aviso generados en el navegador (sin archivos ni créditos). */
export type SoundId = "campana" | "arpa" | "gota" | "suave" | "silencio";
export const SOUNDS: { id: SoundId; label: string; notes: number[] }[] = [
  { id: "campana", label: "Campana de paz", notes: [880, 1320] },
  { id: "arpa", label: "Arpa", notes: [523, 659, 784, 1047] },
  { id: "gota", label: "Gota de agua", notes: [1200, 700] },
  { id: "suave", label: "Suave", notes: [440, 554] },
  { id: "silencio", label: "Sin sonido", notes: [] },
];
const KEY = "origen:notif-sound";
export function getSound(): SoundId {
  if (typeof window === "undefined") return "campana";
  const v = window.localStorage.getItem(KEY) as SoundId | null;
  return SOUNDS.some((s) => s.id === v) ? (v as SoundId) : "campana";
}
export function setSound(id: SoundId) { window.localStorage.setItem(KEY, id); }
export function playSound(id: SoundId = getSound()) {
  if (typeof window === "undefined") return;
  const s = SOUNDS.find((x) => x.id === id);
  if (!s || !s.notes.length) return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    s.notes.forEach((f, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f;
      const t = ctx.currentTime + i * 0.14;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.65);
    });
    setTimeout(() => ctx.close().catch(() => undefined), 1500);
  } catch { /* noop */ }
}
