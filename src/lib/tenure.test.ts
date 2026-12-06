import { describe, expect, it } from "vitest";
import { matchesTenure, tenureRange } from "./tenure";

const now = new Date("2026-12-06T12:00:00.000Z");

describe("campañas por antigüedad", () => {
  it("el grupo de 1 mes incluye desde 1 hasta antes de 3 meses", () => {
    expect(matchesTenure("2026-10-06T12:00:00.000Z", 1, now)).toBe(true);
    expect(matchesTenure("2026-08-06T12:00:00.000Z", 1, now)).toBe(false);
    expect(matchesTenure("2026-11-20T12:00:00.000Z", 1, now)).toBe(false);
  });
  it("los grupos 3, 6 y 9 meses tienen límites exactos", () => {
    expect(matchesTenure("2026-09-06T12:00:00.000Z", 3, now)).toBe(true);
    expect(matchesTenure("2026-06-06T12:00:00.000Z", 6, now)).toBe(true);
    expect(matchesTenure("2026-03-06T12:00:00.000Z", 9, now)).toBe(true);
    expect(matchesTenure("2026-09-06T12:00:00.000Z", 9, now)).toBe(false);
  });
  it("el grupo de 12 meses incluye un año o más", () => {
    expect(matchesTenure("2025-12-06T12:00:00.000Z", 12, now)).toBe(true);
    expect(matchesTenure("2020-01-01T00:00:00.000Z", 12, now)).toBe(true);
    expect(matchesTenure("2026-01-01T00:00:00.000Z", 12, now)).toBe(false);
  });
  it("sin segmento llega a todos y conserva el rango UTC", () => {
    expect(matchesTenure("2026-12-06T12:00:00.000Z", null, now)).toBe(true);
    expect(tenureRange(12, now)).toEqual({ newestCreatedAt: "2025-12-06T12:00:00.000Z", oldestCreatedAt: null });
  });
});
