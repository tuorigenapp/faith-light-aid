import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { aiAudience, applyCoupon, buildTemplates, pickCoupon, renderEmailHtml, splitDiscount, type HotmartCoupon } from "./marketing-render";

const c = (o: Partial<HotmartCoupon>): HotmartCoupon => ({ id: "1", text: "50% OFF anual", code: "ORIGEN50", url: "https://pay.hotmart.com/X?off=abc", plan: "all", active: true, ...o });

describe("bandeja de cupones", () => {
  it("ignora cupones pausados o con enlace inválido", () => {
    expect(pickCoupon([c({ active: false }), c({ id: "2", url: "pay.hotmart.com" })])).toBeNull();
  });
  it("sin cupón activo la plantilla no promete descuento y lleva a planes", () => {
    const r = applyCoupon({ discount_label: "60% OFF", button_url: "/x" }, null);
    expect(r.discount_label).toBeNull();
    expect(r.button_url).toBe("/membresia");
  });
  it("con cupón usa su texto, código y enlace exactos", () => {
    const r = applyCoupon({ discount_label: "60% OFF", button_url: "/x" }, c({}));
    expect(splitDiscount(r.discount_label)).toEqual({ text: "50% OFF anual", code: "ORIGEN50" });
    expect(r.button_url).toBe("https://pay.hotmart.com/X?off=abc");
    expect(renderEmailHtml({ subject: "s", content: "c", ...r, button_text: "Usar" }, { name: "Ana" })).toContain("ORIGEN50");
  });
  it("mantiene la duración real del bono en la pieza de remarketing", () => {
    const r = applyCoupon({ discount_label: "60% OFF", button_url: "/x" }, c({ duration_months: 3 }));
    expect(splitDiscount(r.discount_label).text).toBe("50% OFF anual · 3 meses");
  });
  it("omite la duración cuando Hotmart no la tiene configurada", () => {
    const r = applyCoupon({ discount_label: "60% OFF", button_url: "/x" }, c({ duration_months: null }));
    expect(splitDiscount(r.discount_label).text).toBe("50% OFF anual");
  });
});

describe("audiencias del asistente de remarketing", () => {
  it("alterna compras sin terminar y período de gracia en los 3 correos", () => {
    expect(aiAudience("remarketing", "email", 0)).toBe("onboarding_incomplete");
    expect(aiAudience("remarketing", "email", 1)).toBe("grace");
    expect(aiAudience("remarketing", "email", 2)).toBe("onboarding_incomplete");
  });
  it("reserva la cuarta push para quienes tienen 3 días o menos de gracia", () => {
    expect(aiAudience("remarketing", "push", 3)).toBe("grace_ending");
    expect(aiAudience("marketing", "push", 3)).toBe("all");
  });
});

describe("plantillas", () => {
  it("siguen siendo 100 e incluyen Reyes, Trabajador y Día del Niño", () => {
    const all = buildTemplates();
    expect(all).toHaveLength(100);
    const titles = all.map((t) => t.headline).join("|");
    for (const f of ["Día de Reyes", "Día del Trabajador", "Día del Niño"]) expect(titles).toContain(f);
  });
  it("cada una de las 100 plantillas tiene su propio archivo de imagen", () => {
    const missing = buildTemplates().map((t) => t.image_url).filter((url) => !url || !existsSync(`public${url}`));
    expect(missing).toEqual([]);
    expect(new Set(buildTemplates().map((t) => t.image_url)).size).toBe(100);
  });
  it("un flyer completo no duplica su titular y contenido debajo de la imagen", () => {
    const html = renderEmailHtml({ subject: "Navidad", headline: "Navidad: el regalo de la paz", content: "Texto que no debe repetirse", image_url: "/email/flyers/fechas-15.webp", button_text: "Regalar ORÍGEN", button_url: "/invita", full_flyer: true }, { name: "Ana" });
    expect(html).not.toContain("Texto que no debe repetirse");
    expect(html).not.toContain("Regalar ORÍGEN");
    expect(html).toContain("Dejar de recibir estos mensajes");
  });
  it("solo usan colores de la paleta ORÍGEN", () => {
    const palette = ["#6d4aff", "#4b2fb8", "#7a3fa0", "#16a34a", "#a77b2c"];
    for (const t of buildTemplates()) expect(palette).toContain(t.accent);
  });
});
