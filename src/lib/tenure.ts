export const TENURE_SEGMENTS = [1, 3, 6, 9, 12] as const;
export type TenureSegment = (typeof TENURE_SEGMENTS)[number];

/** Segmentos progresivos: 1 = de 1 a <3 meses; 12 = un año o más. */
export function tenureRange(months: TenureSegment, now = new Date()) {
  const next: Record<TenureSegment, number | null> = { 1: 3, 3: 6, 6: 9, 9: 12, 12: null };
  const olderThan = new Date(now);
  olderThan.setUTCMonth(olderThan.getUTCMonth() - months);
  const newerThan = next[months] === null ? null : new Date(now);
  if (next[months] !== null) newerThan!.setUTCMonth(newerThan!.getUTCMonth() - next[months]!);
  return { newestCreatedAt: olderThan.toISOString(), oldestCreatedAt: newerThan?.toISOString() ?? null };
}

export function matchesTenure(createdAt: string, months: number | null | undefined, now = new Date()): boolean {
  if (!months) return true;
  if (!TENURE_SEGMENTS.includes(months as TenureSegment)) return false;
  const created = new Date(createdAt).getTime();
  if (!Number.isFinite(created)) return false;
  const range = tenureRange(months as TenureSegment, now);
  const newest = new Date(range.newestCreatedAt).getTime();
  const oldest = range.oldestCreatedAt ? new Date(range.oldestCreatedAt).getTime() : null;
  return created <= newest && (oldest === null || created > oldest);
}

export function tenureLabel(months: number | null | undefined): string {
  if (!months) return "Todas las antigüedades";
  if (months === 12) return "12 meses o más";
  const next: Record<number, number> = { 1: 3, 3: 6, 6: 9, 9: 12 };
  return `${months} a menos de ${next[months]} meses`;
}
