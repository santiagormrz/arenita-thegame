/** Formato del reloj: m:ss (frames a 60 por segundo). */
export function formatClock(frames: number): string {
  const total = Math.floor(frames / 60);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
